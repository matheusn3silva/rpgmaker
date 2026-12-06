import { randomBytes } from 'node:crypto'
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE, toBoardToken, tokenMaximums, type TokenRow } from './board.mapper'
import { MESSAGE_INCLUDE, toChatMessage } from './chat.mapper'
import { DEAD_TOKEN, deathError, deathMessage } from './domain/token-death'
import { TablePolicy } from './domain/table-policy'
import { applyDamage, applyHealing, EFFECT_LIMITS, normalizeEffect, readEffects, storedAfterMaxChange, type TokenEffect } from './domain/token-effects'
import type { AddEffectDto, HitTokenDto } from './dto/combat-input.dto'
import { TableEvents } from './realtime/table-events'
import { TableAccess } from './table-access.service'

/** Id de efeito: curto, só letras minúsculas e números. */
const EFFECT_ID = /^[a-z0-9]{1,16}$/

/** Tentativas quando duas pessoas mexem na mesma peça ao mesmo tempo. */
const ATTEMPTS = 3

/**
 * Combate na mesa: dano/cura (o escudo absorve primeiro) e efeitos (buffs/debuffs) das peças.
 * Quem pode: quem controla a peça (o dono ou o Mestre), como a Vida.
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
    return this.mutate(userId, tableId, tokenId, (row) => {
      if (row.dead) throw new BadRequestException(DEAD_TOKEN)
      const token = toBoardToken(row)
      if (dto.kind === 'CURA') return { hp: applyHealing(token.hp, token.maxHp, dto.amount) }
      const result = applyDamage({ hp: token.hp, shield: token.shield }, dto.amount)
      return { hp: result.hp, shield: result.shield }
    })
  }

  /** Põe um efeito na peça. Se ele aumenta a Vida/Centelha máxima, o valor atual sobe junto. */
  addEffect(userId: number, tableId: number, tokenId: number, dto: AddEffectDto) {
    return this.mutate(userId, tableId, tokenId, (row) => {
      const effects = readEffects(row.effects)
      if (effects.length >= EFFECT_LIMITS.perToken) {
        throw new BadRequestException(`Cada peça pode ter até ${EFFECT_LIMITS.perToken} efeitos`)
      }
      const effect = normalizeEffect(newEffectId(effects), {
        name: dto.name,
        kind: dto.kind,
        maxHp: dto.maxHp ?? 0,
        // Criaturas não têm Centelha
        maxSpark: row.characterId === null ? 0 : (dto.maxSpark ?? 0),
        test: dto.test ?? null,
      })
      return withEffects(row, [...effects, effect])
    })
  }

  /** Tira um efeito da peça (a Vida/Centelha atual só não passa do novo máximo). */
  removeEffect(userId: number, tableId: number, tokenId: number, effectId: string) {
    if (!EFFECT_ID.test(effectId)) throw new NotFoundException('Efeito não encontrado')
    return this.mutate(userId, tableId, tokenId, (row) => {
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
   * Lê a peça, calcula a mudança e grava só se ninguém mexeu nela no meio tempo
   * (dois danos ao mesmo tempo não se perdem). Depois avisa a mesa.
   */
  private async mutate(userId: number, tableId: number, tokenId: number, change: (row: TokenRow) => Prisma.TableTokenUpdateManyMutationInput) {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const row = await this.access.controllableToken(userId, tableId, tokenId)
      const { count } = await this.prisma.tableToken.updateMany({ where: { id: row.id, updatedAt: row.updatedAt }, data: change(row) })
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
