import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { hpPublic, tokenName } from './board.mapper'
import { MESSAGE_INCLUDE, toChatMessage } from './chat.mapper'
import {
  BATTLE_TOKEN_SELECT,
  type BattleToken,
  type BoardCombat,
  combatState,
  entryFor,
  INITIATIVE_SYSTEM_SELECT,
  initiativeAttribute,
  type InitiativeRules,
  initiativeRules,
  initiativeValueOf,
  liveCombat,
  toBoardCombat,
} from './combat.mapper'
import { parseFormula, rollTerms, type RollResult } from './domain/dice'
import {
  addEntry,
  beginCombat,
  combatMessages,
  COMBAT_LIMITS,
  type CombatState,
  currentTokenId,
  endTurn,
  hasRolled,
  type IsActive,
  isRolling,
  moveEntry,
  nextRound,
  pendingEntries,
  recordInitiative,
  removeEntry,
  rollingCombat,
  turnChanged,
} from './domain/initiative'
import { type InitiativeRoll, initiativeFormula, initiativeRoll, initiativeScore, initiativeTest } from './domain/initiative-roll'
import { audienceHasPlayers, audienceIncludes } from './domain/scene-rules'
import { TablePolicy } from './domain/table-policy'
import { readEffects, testEffectNames, testModeWithEffects, tickMessage } from './domain/token-effects'
import type { AddCombatantDto, RollInitiativeDto, StartBattleDto, UpdateCombatantDto } from './dto/combat-input.dto'
import { TableEvents } from './realtime/table-events'
import { type SceneTarget, TableAccess } from './table-access.service'
import { TableCombatService } from './table-combat.service'

const NO_BATTLE = 'Não há batalha nesta cena'
const NOT_IN_BATTLE = 'Essa peça não está na batalha'
const STILL_ROLLING = 'A batalha ainda não começou: falta rolar a iniciativa'
/** Tentativas quando duas pessoas mexem na batalha ao mesmo tempo. */
const ATTEMPTS = 3

/** Uma iniciativa rolada: o resultado (para a fila) e a mensagem do chat (publicada depois de gravar). */
interface RolledInitiative {
  tokenId: number
  score: number
  roll: InitiativeRoll
  message: { characterName: string; text: string; roll: RollResult & { test?: ReturnType<typeof initiativeTest> } }
}

interface ChangeContext {
  byId: Map<number, BattleToken>
  rules: InitiativeRules
  isActive: IsActive
  /** Rola a iniciativa da peça (os dados são rolados aqui, no servidor). */
  roll: (token: BattleToken) => RolledInitiative
  /** Alguém com a mesa aberta ainda precisa rolar a iniciativa desta peça? */
  waitsFor: (tokenId: number) => boolean
}

/** Resultado de uma mudança: o novo estado e, se for o caso, de quem foi o turno que terminou. */
interface ChangeResult {
  state: CombatState
  /** Peça cujo turno terminou (finalizar ação, passar rodada): os efeitos com duração perdem um turno. */
  finished?: number | null
  /** Iniciativas roladas nesta mudança (vão para o chat). */
  rolls?: RolledInitiative[]
}

/**
 * Batalha da cena: fila de iniciativa, turnos e rodadas (regras em `domain/initiative.ts`).
 *
 * A iniciativa é um teste (`domain/initiative-roll.ts`): o Mestre escolhe as peças, cada um
 * rola a da sua peça (o Mestre, a das criaturas) e, quando ninguém com a mesa aberta falta
 * rolar, o servidor rola pelos que não estão (e pelas peças mortas) e a batalha começa.
 * Quem está na vez (ou o Mestre) finaliza a ação; o Mestre passa a rodada e termina.
 * Os efeitos por turno agem no início do turno do alvo (regra do autor).
 */
@Injectable()
export class TableBattleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: TableAccess,
    private readonly events: TableEvents,
    private readonly combat: TableCombatService,
  ) {}

  /** (Mestre) Começa a rolagem de iniciativa. Sem `tokenIds`: todas as peças vivas da cena. */
  async start(userId: number, tableId: number, sceneId: number | undefined, dto: StartBattleDto) {
    const me = await this.access.requireMaster(userId, tableId)
    const scene = await this.access.sceneFor(me, sceneId)
    const tokens = await this.prisma.tableToken.findMany({ where: { sceneId: scene.id }, select: BATTLE_TOKEN_SELECT, orderBy: { id: 'asc' } })
    const wanted = dto.tokenIds ? new Set(dto.tokenIds) : null
    const chosen = tokens.filter((t) => (wanted ? wanted.has(t.id) : !t.dead))
    if (!chosen.length) throw new BadRequestException('Não há peças para a batalha')

    const rules = await this.rules(tableId)
    const state = rollingCombat(chosen.map((t) => entryFor(t, rules)))
    try {
      await this.prisma.tableCombat.create({ data: { sceneId: scene.id, ...stored(state) } })
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new ConflictException('Já há uma batalha nesta cena')
      throw err
    }
    await this.say(tableId, userId, scene, combatMessages.rolling(initiativeAttribute(rules.source)))
    this.publish(userId, tableId, scene, state)
    // Se ninguém com a mesa aberta precisa rolar, o servidor rola por todos e a batalha já começa
    return this.change(userId, tableId, scene, (s) => ({ state: s }))
  }

  /**
   * Rola a iniciativa das peças (quem controla cada uma: o dono ou o Mestre). As que já
   * rolaram são puladas. Quando ninguém mais falta, a batalha começa sozinha.
   */
  async rollInitiative(userId: number, tableId: number, sceneId: number | undefined, dto: RollInitiativeDto) {
    const me = await this.access.membership(userId, tableId)
    return this.change(userId, tableId, await this.access.sceneFor(me, sceneId), (state, ctx) => {
      let next = state
      const rolls: RolledInitiative[] = []
      for (const tokenId of new Set(dto.tokenIds)) {
        const entry = next.entries.find((e) => e.tokenId === tokenId)
        if (!entry) throw new NotFoundException(NOT_IN_BATTLE)
        const token = ctx.byId.get(tokenId)!
        if (!TablePolicy.canControlToken(me.role, token.ownerId === userId)) {
          throw new ForbiddenException('Só quem controla a peça (ou o Mestre) rola a iniciativa dela')
        }
        if (hasRolled(entry)) continue
        const rolled = ctx.roll(token)
        next = recordInitiative(next, tokenId, rolled.score, rolled.roll)
        rolls.push(rolled)
      }
      if (!rolls.length) throw new ConflictException('A iniciativa já foi rolada')
      return { state: next, rolls }
    })
  }

  /** (Mestre) Não espera mais ninguém: o servidor rola pelas peças que faltam e a batalha começa. */
  async finishInitiative(userId: number, tableId: number, sceneId: number | undefined) {
    const me = await this.access.requireMaster(userId, tableId)
    return this.change(userId, tableId, await this.access.sceneFor(me, sceneId), (state, ctx) => {
      if (!pendingEntries(state).length) throw new ConflictException('Todos já rolaram a iniciativa')
      return rollPending(state, ctx)
    })
  }

  /** Finaliza a ação de quem está na vez (ele mesmo ou o Mestre). Depois do último, a rodada vira sozinha. */
  async endTurn(userId: number, tableId: number, sceneId: number | undefined, tokenId: number) {
    const me = await this.access.membership(userId, tableId)
    return this.change(userId, tableId, await this.access.sceneFor(me, sceneId), (state, { byId, isActive }) => {
      if (isRolling(state)) throw new ConflictException(STILL_ROLLING)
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
      if (isRolling(state)) throw new ConflictException(STILL_ROLLING)
      if (state.round !== round) throw new ConflictException('A rodada já passou. Veja a fila de novo.')
      return { state: nextRound(state, isActive), finished: currentTokenId(state) }
    })
  }

  /**
   * (Mestre) Põe uma peça da cena na batalha. Ela espera no fim da fila (sem vez) até rolar
   * a iniciativa; se o dono não está com a mesa aberta, o servidor rola na hora.
   */
  async addCombatant(userId: number, tableId: number, sceneId: number | undefined, dto: AddCombatantDto) {
    const me = await this.access.requireMaster(userId, tableId)
    return this.change(userId, tableId, await this.access.sceneFor(me, sceneId), (state, { byId, rules }) => {
      const token = byId.get(dto.tokenId)
      if (!token) throw new NotFoundException('Peça não encontrada nesta cena')
      if (state.entries.some((e) => e.tokenId === token.id)) throw new ConflictException('Essa peça já está na batalha')
      if (state.entries.length >= COMBAT_LIMITS.entries) throw new BadRequestException(`A batalha pode ter até ${COMBAT_LIMITS.entries} peças`)
      return { state: addEntry(state, entryFor(token, rules)) }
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

  /** (Mestre) Muda a posição de uma peça na fila (reordenar à mão). */
  async updateCombatant(userId: number, tableId: number, sceneId: number | undefined, tokenId: number, dto: UpdateCombatantDto) {
    const me = await this.access.requireMaster(userId, tableId)
    return this.change(userId, tableId, await this.access.sceneFor(me, sceneId), (state) => {
      if (!state.entries.some((e) => e.tokenId === tokenId)) throw new NotFoundException(NOT_IN_BATTLE)
      if (isRolling(state)) throw new ConflictException('A ordem sai da iniciativa: espere todos rolarem')
      return { state: dto.position === undefined ? state : moveEntry(state, tokenId, dto.position) }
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
   * Antes de gravar, a iniciativa se acerta sozinha (`settle`). Depois: as rolagens no chat,
   * fim do turno de quem terminou, aviso de começo/rodada nova, a batalha para a cena e o início
   * do turno de quem entrou na vez (que pode perder a vez e passar o turno: `skipped` conta
   * quantos turnos já passaram sozinhos seguidos).
   */
  private async change(
    userId: number,
    tableId: number,
    scene: SceneTarget,
    fn: (state: CombatState, ctx: ChangeContext) => ChangeResult,
    skipped = 0,
  ): Promise<BoardCombat> {
    const [rules, online, players] = await Promise.all([this.rules(tableId), this.events.onlineUserIds(tableId), this.access.players(tableId)])
    const playerIds = new Set(players.map((p) => p.userId))
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const [row, tokens] = await Promise.all([
        this.prisma.tableCombat.findUnique({ where: { sceneId: scene.id } }),
        this.prisma.tableToken.findMany({ where: { sceneId: scene.id }, select: BATTLE_TOKEN_SELECT }),
      ])
      if (!row) throw new NotFoundException(NO_BATTLE)
      const byId = new Map(tokens.map((t) => [t.id, t]))
      const ctx: ChangeContext = {
        byId,
        rules,
        isActive: activeIn(byId),
        roll: (token) => rollInitiativeOf(token, rules),
        waitsFor: (tokenId) => {
          const token = byId.get(tokenId)
          if (!token || token.dead || !online.has(token.ownerId)) return false
          return audienceIncludes(scene.audience, { userId: token.ownerId, isMaster: !playerIds.has(token.ownerId) })
        },
      }
      const saved = combatState(row)
      // Peças que saíram da cena saem da fila antes de qualquer coisa
      const changed = fn(liveCombat(saved, tokens), ctx)
      const settled = settle(changed.state, ctx)
      const state = settled.state
      const rolls = [...(changed.rolls ?? []), ...settled.rolls]
      const finished = changed.finished ?? null
      if (sameState(saved, state)) return toBoardCombat(state)

      const { count } = await this.prisma.tableCombat.updateMany({ where: { id: row.id, updatedAt: row.updatedAt }, data: stored(state) })
      if (count === 0) continue

      for (const rolled of rolls) await this.post(tableId, userId, scene, rolled.message)
      if (finished !== null) {
        const ended = await this.combat.turnEnd(userId, tableId, finished)
        if (ended) await this.say(tableId, userId, scene, combatMessages.expired(ended.token.name, ended.expired))
      }
      const first = nameOf(byId, currentTokenId(state))
      if (isRolling(saved) && !isRolling(state)) await this.say(tableId, userId, scene, combatMessages.started(first))
      else if (state.round > saved.round) await this.say(tableId, userId, scene, combatMessages.round(state.round, first))
      const combat = this.publish(userId, tableId, scene, state)
      if (turnChanged(saved, state)) {
        // Se a peça da vez perdeu a vez, o turno passou de novo: vale a batalha mais nova
        const after = await this.startTurn(userId, tableId, scene, currentTokenId(state), skipped, state.entries.length)
        if (after) return after
      }
      return combat
    }
    throw new ConflictException('A batalha mudou ao mesmo tempo. Tente de novo.')
  }

  /** O que o sistema da mesa diz sobre o teste de iniciativa. */
  private async rules(tableId: number): Promise<InitiativeRules> {
    const table = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { system: { select: INITIATIVE_SYSTEM_SELECT } } })
    return initiativeRules(table.system)
  }

  /**
   * Começou o turno da peça: os efeitos por turno agem (e o chat conta o que aconteceu). Se um
   * efeito tira a vez dela, o turno passa sozinho e devolve a batalha depois disso. No máximo uma
   * volta da fila seguida (`limit` = peças na fila): uma mesa toda atordoada não vira um laço,
   * e quem está na vez depois disso espera o Finalizar.
   */
  private async startTurn(
    userId: number,
    tableId: number,
    scene: SceneTarget,
    tokenId: number | null,
    skipped: number,
    limit: number,
  ): Promise<BoardCombat | null> {
    if (tokenId === null) return null
    const started = await this.combat.turnStart(userId, tableId, tokenId)
    if (!started) return null
    await this.say(tableId, userId, scene, tickMessage(started.token.name, started.ticks, hpPublic(started.token)))
    if (!started.skipBy || skipped >= limit) return null
    await this.say(tableId, userId, scene, combatMessages.skipped(started.token.name, started.skipBy))
    return this.change(
      userId,
      tableId,
      scene,
      (state, { isActive }) => {
        // Alguém já passou a vez no meio tempo: nada a fazer
        if (isRolling(state) || currentTokenId(state) !== tokenId) return { state }
        return { state: endTurn(state, isActive), finished: tokenId }
      },
      skipped + 1,
    )
  }

  /** Avisa a cena e devolve a batalha como o frontend recebe. */
  private publish(userId: number, tableId: number, scene: SceneTarget, state: CombatState) {
    const combat = toBoardCombat(state)
    this.events.combatChanged(tableId, scene.id, combat, userId, scene.audience)
    return combat
  }

  /** Mensagem da batalha no chat (ver `post`). */
  private async say(tableId: number, userId: number, scene: SceneTarget, text: string | null) {
    if (text) await this.post(tableId, userId, scene, { text })
  }

  /**
   * Publica no chat (o chat é um só para a mesa, de qualquer cena com jogadores; numa cena
   * sem nenhum jogador, em preparo, a batalha é segredo do Mestre).
   */
  private async post(tableId: number, userId: number, scene: SceneTarget, message: { text: string; characterName?: string; roll?: object }) {
    if (!audienceHasPlayers(scene.audience, (await this.access.players(tableId)).length)) return
    const row = await this.prisma.tableMessage.create({
      data: {
        tableId,
        authorId: userId,
        text: message.text,
        characterName: message.characterName ?? null,
        ...(message.roll ? { roll: message.roll as unknown as Prisma.InputJsonValue } : {}),
      },
      include: MESSAGE_INCLUDE,
    })
    this.events.chatMessage(tableId, toChatMessage(row))
  }
}

/**
 * Teste de iniciativa de uma peça (no servidor, ninguém trapaceia). Os efeitos com
 * vantagem/desvantagem nos testes valem aqui também.
 */
function rollInitiativeOf(token: BattleToken, rules: InitiativeRules): RolledInitiative {
  const value = initiativeValueOf(token, rules)
  const effects = readEffects(token.effects)
  const mode = testModeWithEffects('NORMAL', effects)
  const parsed = parseFormula(initiativeFormula(rules.rule, mode, value))
  if (!parsed.ok) throw new BadRequestException(parsed.error)
  const result = rollTerms(parsed.formula, parsed.terms)
  const dice = result.terms[0]
  const natural = dice && 'rolls' in dice ? dice.subtotal : result.total
  const roll = initiativeRoll(rules.rule, value, natural, result.total)
  const attribute = initiativeAttribute(rules.source)
  const test = value !== null && attribute ? initiativeTest(rules.rule, attribute, value, mode, roll, testEffectNames(effects)) : undefined
  return {
    tokenId: token.id,
    score: initiativeScore(rules.rule, roll),
    roll,
    message: { characterName: tokenName(token), text: test?.name ?? 'Iniciativa', roll: { ...result, ...(test ? { test } : {}) } },
  }
}

/** Rola pelas peças que ainda não rolaram (só as que `which` escolher). */
function rollPending(state: CombatState, ctx: ChangeContext, which: (tokenId: number) => boolean = () => true) {
  let next = state
  const rolls: RolledInitiative[] = []
  for (const entry of pendingEntries(state)) {
    const token = ctx.byId.get(entry.tokenId)
    if (!token || !which(token.id)) continue
    const rolled = ctx.roll(token)
    next = recordInitiative(next, entry.tokenId, rolled.score, rolled.roll)
    rolls.push(rolled)
  }
  return { state: next, rolls }
}

/**
 * A iniciativa se acerta sozinha:
 * - rolando: se ninguém com a mesa aberta (e vendo a cena) ainda precisa rolar, o servidor
 *   rola pelos que faltam (jogadores fora da mesa, peças mortas) e a batalha começa;
 * - batalha andando (peça que entrou depois): quem não está com a mesa aberta rola na hora.
 */
function settle(state: CombatState, ctx: ChangeContext): { state: CombatState; rolls: RolledInitiative[] } {
  const offline = (tokenId: number) => !ctx.waitsFor(tokenId)
  if (!isRolling(state)) return rollPending(state, ctx, offline)
  if (!pendingEntries(state).every((e) => offline(e.tokenId))) return { state, rolls: [] }
  const rolled = rollPending(state, ctx)
  return { state: rolled.state.entries.length ? beginCombat(rolled.state, ctx.isActive) : rolled.state, rolls: rolled.rolls }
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
