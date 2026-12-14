import { randomBytes } from 'node:crypto'
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE, toBoardToken, tokenForViewer, tokenMaximums, type TokenRow } from './board.mapper'
import { MESSAGE_INCLUDE, toChatMessage } from './chat.mapper'
import { DEAD_TOKEN, deathError, deathMessage } from './domain/token-death'
import { TablePolicy } from './domain/table-policy'
import {
  applyDamage,
  applyHealing,
  EFFECT_LIMITS,
  endOfTurn,
  normalizeEffect,
  readEffects,
  skipTurnEffect,
  startOfTurn,
  storedAfterMaxChange,
  type TokenEffect,
  type TurnTick,
} from './domain/token-effects'
import type { AddEffectDto, HitTokenDto } from './dto/combat-input.dto'
import { TableEvents } from './realtime/table-events'
import { TableAccess } from './table-access.service'

/** Id de efeito: curto, só letras minúsculas e números. */
const EFFECT_ID = /^[a-z0-9]{1,16}$/

/** Tentativas quando duas pessoas mexem na mesma peça ao mesmo tempo. */
const ATTEMPTS = 3

/**
 * Combate na mesa: dano/cura (o escudo absorve primeiro) e efeitos (buffs/debuffs) das peças.
 * Quem pode: qualquer pessoa da mesa, em qualquer peça que ela vê (`TablePolicy.canAffectToken`).
 * A resposta vem como quem pediu pode ver: sem a Vida secreta de criaturas e NPCs.
 */
@Injectable()
export class TableCombatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: TableAccess,
    private readonly events: TableEvents,
  ) {}

  /** Dano (tira do escudo e depois da Vida) ou cura (até a Vida máxima). */
  hit(userId: number, tableId: number, tokenId: number, dto: HitTokenDto) {
    return this.affect(userId, tableId, tokenId, (row) => {
      if (row.dead) throw new BadRequestException(DEAD_TOKEN)
      const token = toBoardToken(row)
      if (dto.kind === 'CURA') return { hp: applyHealing(token.hp, token.maxHp, dto.amount) }
      const result = applyDamage({ hp: token.hp, shield: token.shield }, dto.amount)
      return { hp: result.hp, shield: result.shield }
    })
  }

  /** Põe um efeito na peça. Se ele aumenta a Vida/Centelha máxima, o valor atual sobe junto. */
  addEffect(userId: number, tableId: number, tokenId: number, dto: AddEffectDto) {
    return this.affect(userId, tableId, tokenId, (row) => {
      const effects = readEffects(row.effects)
      if (effects.length >= EFFECT_LIMITS.perToken) {
        throw new BadRequestException(`Cada peça pode ter até ${EFFECT_LIMITS.perToken} efeitos`)
      }
      const effect = normalizeEffect(newEffectId(effects), {
        name: dto.name,
        kind: dto.kind,
        icon: dto.icon ?? null,
        maxHp: dto.maxHp ?? 0,
        // Criaturas não têm Centelha
        maxSpark: row.characterId === null ? 0 : (dto.maxSpark ?? 0),
        test: dto.test ?? null,
        perTurn: dto.perTurn ?? 0,
        turns: dto.turns ?? null,
        skipTurn: dto.skipTurn ?? false,
      })
      return withEffects(row, [...effects, effect])
    })
  }

  /** Tira um efeito da peça (a Vida/Centelha atual só não passa do novo máximo). */
  removeEffect(userId: number, tableId: number, tokenId: number, effectId: string) {
    if (!EFFECT_ID.test(effectId)) throw new NotFoundException('Efeito não encontrado')
    return this.affect(userId, tableId, tokenId, (row) => {
      const effects = readEffects(row.effects)
      if (!effects.some((e) => e.id === effectId)) throw new NotFoundException('Efeito não encontrado')
      return withEffects(
        row,
        effects.filter((e) => e.id !== effectId),
      )
    })
  }

  /**
   * (Mestre) Confirma que a peça sem Vida morreu, ou desfaz (reviver). Vale só nesta mesa:
   * a ficha não muda. Avisa no chat, para ficar no registro da sessão.
   */
  async setDeath(userId: number, tableId: number, tokenId: number, dead: boolean) {
    const me = await this.access.membership(userId, tableId)
    if (!TablePolicy.canManage(me.role)) throw new ForbiddenException('Só o Mestre decide se uma peça morreu')
    let changed = false
    const token = await this.mutate(userId, tableId, tokenId, (row) => {
      const problem = deathError(dead, toBoardToken(row).hp)
      if (problem) throw new BadRequestException(problem)
      changed = row.dead !== dead
      return { dead }
    })
    if (changed) {
      const row = await this.prisma.tableMessage.create({
        data: { tableId, authorId: userId, text: deathMessage(token.name, dead) },
        include: MESSAGE_INCLUDE,
      })
      this.events.chatMessage(tableId, toChatMessage(row))
    }
    return token
  }

  /**
   * Batalha: começou o turno da peça. Os efeitos por turno agem (dano/cura), mesmo que quem
   * passou a vez não controle a peça. Devolve a peça e o que aconteceu (`null` = nada).
   */
  async turnStart(userId: number, tableId: number, tokenId: number) {
    let ticks: TurnTick[] = []
    let skipBy: string | null = null
    const token = await this.write(userId, tableId, () => this.battleToken(tableId, tokenId), (row) => {
      const current = toBoardToken(row)
      const effects = readEffects(row.effects)
      const result = startOfTurn({ hp: current.hp, shield: current.shield, maxHp: current.maxHp, dead: row.dead }, effects)
      ticks = result.ticks
      // Peça morta não age nem perde a vez: a fila já a pula
      skipBy = row.dead ? null : skipTurnEffect(effects)
      return ticks.length ? { hp: result.hp, shield: result.shield } : null
    })
    return token && (ticks.length || skipBy) ? { token, ticks, skipBy } : null
  }

  /** Batalha: terminou o turno da peça. Os efeitos com duração perdem um turno; devolve os que acabaram. */
  async turnEnd(userId: number, tableId: number, tokenId: number) {
    let expired: string[] = []
    const token = await this.write(userId, tableId, () => this.battleToken(tableId, tokenId), (row) => {
      const result = endOfTurn(readEffects(row.effects))
      expired = result.expired
      const changed = result.effects.length !== readEffects(row.effects).length || result.effects.some((e) => e.turns !== null)
      return changed ? withEffects(row, result.effects) : null
    })
    return token && expired.length ? { token, expired } : null
  }

  /** Peça da batalha (quem chama já conferiu a mesa; `null` = saiu do tabuleiro). */
  private battleToken(tableId: number, tokenId: number) {
    return this.prisma.tableToken.findFirst({ where: { id: tokenId, tableId }, include: TOKEN_INCLUDE })
  }

  /**
   * Dano, cura e efeitos (qualquer membro que vê a peça). Devolve a peça como ele pode vê-la:
   * o jogador que acerta um monstro não fica sabendo a Vida dele.
   */
  private async affect(userId: number, tableId: number, tokenId: number, change: (row: TokenRow) => Prisma.TableTokenUpdateManyMutationInput) {
    let viewer = { userId, isMaster: false }
    const token = await this.write(
      userId,
      tableId,
      async () => {
        const { row, me } = await this.access.affectableToken(userId, tableId, tokenId)
        viewer = { userId, isMaster: TablePolicy.canManage(me.role) }
        return row
      },
      change,
    )
    return tokenForViewer(token!, viewer)
  }

  /**
   * Lê a peça, calcula a mudança e grava só se ninguém mexeu nela no meio tempo
   * (dois danos ao mesmo tempo não se perdem). Depois avisa a mesa.
   */
  private async mutate(userId: number, tableId: number, tokenId: number, change: (row: TokenRow) => Prisma.TableTokenUpdateManyMutationInput) {
    const token = await this.write(userId, tableId, () => this.access.controllableToken(userId, tableId, tokenId), change)
    return token!
  }

  /** Grava com concorrência otimista. `change` devolve `null` = nada a mudar (não grava nem avisa). */
  private async write(
    userId: number,
    tableId: number,
    load: () => Promise<TokenRow | null>,
    change: (row: TokenRow) => Prisma.TableTokenUpdateManyMutationInput | null,
  ) {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const row = await load()
      if (!row) return null
      const data = change(row)
      if (!data) return toBoardToken(row)
      const { count } = await this.prisma.tableToken.updateMany({ where: { id: row.id, updatedAt: row.updatedAt }, data })
      if (count === 0) continue
      const updated = await this.prisma.tableToken.findUniqueOrThrow({ where: { id: row.id }, include: TOKEN_INCLUDE })
      const token = toBoardToken(updated)
      this.events.tokenUpdated(tableId, token, userId, await this.access.audienceOf(tableId, updated.sceneId))
      return token
    }
    throw new ConflictException('A peça mudou ao mesmo tempo. Tente de novo.')
  }
}

/** Novos efeitos e a Vida/Centelha atuais ajustadas aos novos máximos. */
function withEffects(row: TokenRow, effects: TokenEffect[]): Prisma.TableTokenUpdateManyMutationInput {
  const before = tokenMaximums(row)
  const after = tokenMaximums({ ...row, effects: effects as unknown as Prisma.JsonValue })
  const data: Prisma.TableTokenUpdateManyMutationInput = {
    effects: effects as unknown as Prisma.InputJsonValue,
    hp: storedAfterMaxChange(row.hp, before.maxHp, after.maxHp),
  }
  if (before.maxSpark !== null && after.maxSpark !== null) data.spark = storedAfterMaxChange(row.spark, before.maxSpark, after.maxSpark)
  return data
}

function newEffectId(existing: TokenEffect[]): string {
  let id = ''
  do id = randomBytes(5).toString('hex')
  while (existing.some((e) => e.id === id))
  return id
}
