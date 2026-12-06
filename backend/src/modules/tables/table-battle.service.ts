import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { hpPublic, tokenName } from './board.mapper'
import { MESSAGE_INCLUDE, toChatMessage } from './chat.mapper'
import { BATTLE_TOKEN_SELECT, type BattleToken, combatState, entryFor, liveCombat, toBoardCombat } from './combat.mapper'
import {
  addEntry,
  combatMessages,
  COMBAT_LIMITS,
  type CombatState,
  currentTokenId,
  endTurn,
  type IsActive,
  moveEntry,
  nextRound,
  removeEntry,
  setInitiative,
  startCombat,
  turnChanged,
} from './domain/initiative'
import { audienceHasPlayers } from './domain/scene-rules'
import { TablePolicy } from './domain/table-policy'
import { tickMessage } from './domain/token-effects'
import type { AddCombatantDto, StartBattleDto, UpdateCombatantDto } from './dto/combat-input.dto'
import { TableEvents } from './realtime/table-events'
import { ONLY_MASTER, type SceneTarget, TableAccess } from './table-access.service'
import { TableCombatService } from './table-combat.service'

const NO_BATTLE = 'Não há batalha nesta cena'
const NOT_IN_BATTLE = 'Essa peça não está na batalha'
/** Tentativas quando duas pessoas mexem na batalha ao mesmo tempo. */
const ATTEMPTS = 3

interface ChangeContext {
  byId: Map<number, BattleToken>
  isActive: IsActive
}

/** Resultado de uma mudança: o novo estado e, se for o caso, de quem foi o turno que terminou. */
interface ChangeResult {
  state: CombatState
  /** Peça cujo turno terminou (finalizar ação, passar rodada): os efeitos com duração perdem um turno. */
  finished?: number | null
}

/**
 * Batalha da cena: fila de iniciativa, turnos e rodadas (regras em `domain/initiative.ts`).
 * O Mestre começa, organiza a fila, passa a rodada e termina; quem está na vez (ou o Mestre)
 * finaliza a ação. Os efeitos por turno agem no início do turno do alvo (regra do autor).
 */
@Injectable()
export class TableBattleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: TableAccess,
    private readonly events: TableEvents,
    private readonly combat: TableCombatService,
  ) {}

  /** (Mestre) Começa a batalha. Sem `tokenIds`: todas as peças vivas da cena. */
  async start(userId: number, tableId: number, sceneId: number | undefined, dto: StartBattleDto) {
    const me = await this.access.requireMaster(userId, tableId)
    const scene = await this.access.sceneFor(me, sceneId)
    const tokens = await this.prisma.tableToken.findMany({ where: { sceneId: scene.id }, select: BATTLE_TOKEN_SELECT, orderBy: { id: 'asc' } })
    const wanted = dto.tokenIds ? new Set(dto.tokenIds) : null
    const chosen = tokens.filter((t) => (wanted ? wanted.has(t.id) : !t.dead))
    if (!chosen.length) throw new BadRequestException('Não há peças para a batalha')

    const byId = new Map(tokens.map((t) => [t.id, t]))
    const state = startCombat(chosen.map((t) => entryFor(t)), activeIn(byId))
    try {
      await this.prisma.tableCombat.create({ data: { sceneId: scene.id, ...stored(state) } })
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new ConflictException('Já há uma batalha nesta cena')
      throw err
    }
    await this.say(tableId, userId, scene, combatMessages.started(nameOf(byId, currentTokenId(state))))
    await this.startTurn(userId, tableId, scene, currentTokenId(state))
    return this.publish(userId, tableId, scene, state)
  }

  /** Finaliza a ação de quem está na vez (ele mesmo ou o Mestre). Depois do último, a rodada vira sozinha. */
  async endTurn(userId: number, tableId: number, sceneId: number | undefined, tokenId: number) {
    const me = await this.access.membership(userId, tableId)
    return this.change(userId, tableId, await this.access.sceneFor(me, sceneId), (state, { byId, isActive }) => {
      const current = currentTokenId(state)
      if (current !== tokenId) throw new ConflictException('A vez já passou. Veja a fila de novo.')
      const token = byId.get(current)!
      if (!TablePolicy.canControlToken(me.role, token.ownerId === userId)) {
        throw new ForbiddenException('Só quem está na vez (ou o Mestre) finaliza a ação')
      }
      return { state: endTurn(state, isActive), finished: current }
    })
  }

  /** (Mestre) Passa a rodada: quem ainda não agiu fica para a próxima. */
  async nextRound(userId: number, tableId: number, sceneId: number | undefined, round: number) {
    const me = await this.access.requireMaster(userId, tableId)
    return this.change(userId, tableId, await this.access.sceneFor(me, sceneId), (state, { isActive }) => {
      if (state.round !== round) throw new ConflictException('A rodada já passou. Veja a fila de novo.')
      return { state: nextRound(state, isActive), finished: currentTokenId(state) }
    })
  }

  /** (Mestre) Põe uma peça da cena na batalha (Iniciativa da ficha, ou a informada). */
  async addCombatant(userId: number, tableId: number, sceneId: number | undefined, dto: AddCombatantDto) {
    const me = await this.access.requireMaster(userId, tableId)
    return this.change(userId, tableId, await this.access.sceneFor(me, sceneId), (state, { byId }) => {
      const token = byId.get(dto.tokenId)
      if (!token) throw new NotFoundException('Peça não encontrada nesta cena')
      if (state.entries.some((e) => e.tokenId === token.id)) throw new ConflictException('Essa peça já está na batalha')
      if (state.entries.length >= COMBAT_LIMITS.entries) throw new BadRequestException(`A batalha pode ter até ${COMBAT_LIMITS.entries} peças`)
      return { state: addEntry(state, entryFor(token, dto.initiative)) }
    })
  }

  /** (Mestre) Tira uma peça da batalha (ela continua no tabuleiro). */
  async removeCombatant(userId: number, tableId: number, sceneId: number | undefined, tokenId: number) {
    const me = await this.access.requireMaster(userId, tableId)
    return this.change(userId, tableId, await this.access.sceneFor(me, sceneId), (state, { isActive }) => {
      if (!state.entries.some((e) => e.tokenId === tokenId)) throw new NotFoundException(NOT_IN_BATTLE)
      return { state: removeEntry(state, tokenId, isActive) }
    })
  }

  /** (Mestre) Muda a Iniciativa e/ou a posição de uma peça na fila. */
  async updateCombatant(userId: number, tableId: number, sceneId: number | undefined, tokenId: number, dto: UpdateCombatantDto) {
    const me = await this.access.requireMaster(userId, tableId)
    return this.change(userId, tableId, await this.access.sceneFor(me, sceneId), (state) => {
      if (!state.entries.some((e) => e.tokenId === tokenId)) throw new NotFoundException(NOT_IN_BATTLE)
      let next = dto.initiative === undefined ? state : setInitiative(state, tokenId, dto.initiative)
      if (dto.position !== undefined) next = moveEntry(next, tokenId, dto.position)
      return { state: next }
    })
  }

  /** (Mestre) Termina a batalha (os efeitos continuam nas peças). */
  async end(userId: number, tableId: number, sceneId: number | undefined) {
    const me = await this.access.requireMaster(userId, tableId)
    const scene = await this.access.sceneFor(me, sceneId)
    const row = await this.prisma.tableCombat.findUnique({ where: { sceneId: scene.id } })
    if (!row) throw new NotFoundException(NO_BATTLE)
    const { count } = await this.prisma.tableCombat.deleteMany({ where: { id: row.id } })
    if (!count) throw new NotFoundException(NO_BATTLE)
    await this.say(tableId, userId, scene, combatMessages.ended(row.round))
    this.events.combatChanged(tableId, scene.id, null, userId, scene.audience)
  }

  /**
   * Uma peça saiu do tabuleiro: tira da fila (se era a vez dela, a vez passa adiante).
   * Sem batalha na cena, não faz nada.
   */
  async tokensGone(userId: number, tableId: number, sceneId: number) {
    const exists = await this.prisma.tableCombat.findUnique({ where: { sceneId }, select: { id: true } })
    if (!exists) return
    const scene: SceneTarget = { id: sceneId, audience: await this.access.audienceOf(tableId, sceneId) }
    await this.change(userId, tableId, scene, (state) => ({ state })).catch(() => undefined)
  }

  /**
   * Lê a batalha e as peças da cena, aplica a mudança e grava só se ninguém mexeu no meio tempo.
   * Depois: fim do turno de quem terminou, aviso de rodada nova, início do turno de quem entrou na vez.
   */
  private async change(userId: number, tableId: number, scene: SceneTarget, fn: (state: CombatState, ctx: ChangeContext) => ChangeResult) {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const [row, tokens] = await Promise.all([
        this.prisma.tableCombat.findUnique({ where: { sceneId: scene.id } }),
        this.prisma.tableToken.findMany({ where: { sceneId: scene.id }, select: BATTLE_TOKEN_SELECT }),
      ])
      if (!row) throw new NotFoundException(NO_BATTLE)
      const byId = new Map(tokens.map((t) => [t.id, t]))
      const saved = combatState(row)
      // Peças que saíram da cena saem da fila antes de qualquer coisa
      const { state, finished = null } = fn(liveCombat(saved, tokens), { byId, isActive: activeIn(byId) })
      if (sameState(saved, state)) return toBoardCombat(state)

      const { count } = await this.prisma.tableCombat.updateMany({ where: { id: row.id, updatedAt: row.updatedAt }, data: stored(state) })
      if (count === 0) continue

      if (finished !== null) {
        const ended = await this.combat.turnEnd(userId, tableId, finished)
        if (ended) await this.say(tableId, userId, scene, combatMessages.expired(ended.token.name, ended.expired))
      }
      if (state.round > saved.round) await this.say(tableId, userId, scene, combatMessages.round(state.round, nameOf(byId, currentTokenId(state))))
      if (turnChanged(saved, state)) await this.startTurn(userId, tableId, scene, currentTokenId(state))
      return this.publish(userId, tableId, scene, state)
    }
    throw new ConflictException('A batalha mudou ao mesmo tempo. Tente de novo.')
  }

  /** Começou o turno da peça: os efeitos por turno agem (e o chat conta o que aconteceu). */
  private async startTurn(userId: number, tableId: number, scene: SceneTarget, tokenId: number | null) {
    if (tokenId === null) return
    const started = await this.combat.turnStart(userId, tableId, tokenId)
    if (started) await this.say(tableId, userId, scene, tickMessage(started.token.name, started.ticks, hpPublic(started.token)))
  }

  /** Avisa a cena e devolve a batalha como o frontend recebe. */
  private publish(userId: number, tableId: number, scene: SceneTarget, state: CombatState) {
    const combat = toBoardCombat(state)
    this.events.combatChanged(tableId, scene.id, combat, userId, scene.audience)
    return combat
  }

  /**
   * Mensagem da batalha no chat (o chat é um só para a mesa, de qualquer cena com jogadores;
   * numa cena sem nenhum jogador, em preparo, a batalha é segredo do Mestre).
   */
  private async say(tableId: number, userId: number, scene: SceneTarget, text: string | null) {
    if (!text || !audienceHasPlayers(scene.audience, (await this.access.players(tableId)).length)) return
    const row = await this.prisma.tableMessage.create({ data: { tableId, authorId: userId, text }, include: MESSAGE_INCLUDE })
    this.events.chatMessage(tableId, toChatMessage(row))
  }
}

/** Peça ainda age? (está na cena e não morreu) */
function activeIn(byId: Map<number, BattleToken>): IsActive {
  return (id) => {
    const token = byId.get(id)
    return !!token && !token.dead
  }
}

function nameOf(byId: Map<number, BattleToken>, tokenId: number | null): string | null {
  const token = tokenId === null ? undefined : byId.get(tokenId)
  return token ? tokenName(token) : null
}

function stored(state: CombatState) {
  return { round: state.round, turn: state.turn, entries: state.entries as unknown as Prisma.InputJsonValue }
}

function sameState(a: CombatState, b: CombatState): boolean {
  return a.round === b.round && a.turn === b.turn && JSON.stringify(a.entries) === JSON.stringify(b.entries)
}
