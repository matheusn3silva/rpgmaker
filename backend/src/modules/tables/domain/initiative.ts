/**
 * Batalha na Mesa (regras puras): fila de iniciativa, turnos e rodadas.
 *
 * Decisões do autor:
 * - (2026-12-12) a iniciativa é um **teste** do atributo de iniciativa do sistema (no RPG
 *   Maker, DES): o Mestre escolhe as peças, cada um rola a da sua peça e, quando todos
 *   rolaram, a ordem sai sozinha (`initiative-roll.ts`). Enquanto isso, a batalha fica na
 *   **rodada 0** ("rolando a iniciativa"). O Mestre também pode reordenar à mão;
 * - **1 rodada = todos os combatentes agiram**: quando o último finaliza a ação,
 *   a próxima rodada começa sozinha. O Mestre também pode passar a rodada;
 * - peças mortas ficam na fila (podem reviver), mas a vez pula por elas. Peças que entram
 *   no meio da batalha esperam no fim da fila (sem vez) até rolarem a iniciativa.
 */
import type { InitiativeRoll } from './initiative-roll'

export interface CombatEntry {
  tokenId: number
  /** Número que ordena a fila (maior age antes). `null` = ainda não rolou a iniciativa. */
  initiative: number | null
  /** Desempate: o valor do atributo de iniciativa (DES). */
  dexterity: number
  /** O teste de iniciativa, para mostrar. Filas antigas (Iniciativa digitada) não têm. */
  roll?: InitiativeRoll
}

export interface CombatState {
  /** Rodada atual (começa em 1). 0 = rolando a iniciativa. */
  round: number
  /** Posição na fila de quem está na vez. */
  turn: number
  /** Fila, na ordem em que agem. */
  entries: CombatEntry[]
}

export const COMBAT_LIMITS = {
  /** Combatentes numa batalha. */
  entries: 60,
  /** Número que ordena a fila, para cada lado (`initiative-roll.ts` fica bem abaixo). */
  initiative: 10_000_000,
  /** Atributo de iniciativa (desempate). */
  dexterity: 9999,
} as const

/** A peça ainda age? (peça morta: a vez pula por ela) */
export type IsActive = (tokenId: number) => boolean

const clampInt = (value: unknown, limit: number) => {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 0
  return Math.min(Math.max(n, -limit), limit)
}

/** Rolando a iniciativa (a batalha ainda não começou). */
export const isRolling = (state: CombatState) => state.round === 0

/** Já rolou a iniciativa? */
export const hasRolled = (entry: CombatEntry) => entry.initiative !== null

/** Ordem da fila: maior número primeiro; empate, maior DES. Quem não rolou vai para o fim. */
export function compareEntries(a: CombatEntry, b: CombatEntry): number {
  if (a.initiative === null || b.initiative === null) {
    return (a.initiative === null ? 1 : 0) - (b.initiative === null ? 1 : 0) || b.dexterity - a.dexterity
  }
  return b.initiative - a.initiative || b.dexterity - a.dexterity
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

function readRoll(raw: unknown): InitiativeRoll | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const { natural, total, outcome } = raw as Record<string, unknown>
  if (!isNumber(natural) || !isNumber(total)) return undefined
  return { natural, total, outcome: typeof outcome === 'string' ? (outcome as InitiativeRoll['outcome']) : null }
}

/** Lê a fila do banco (JSON): sem repetidos, números dentro dos limites. */
export function readEntries(json: unknown): CombatEntry[] {
  if (!Array.isArray(json)) return []
  const seen = new Set<number>()
  const entries: CombatEntry[] = []
  for (const raw of json) {
    if (!raw || typeof raw !== 'object') continue
    const { tokenId, initiative, dexterity, roll } = raw as Record<string, unknown>
    if (typeof tokenId !== 'number' || !Number.isInteger(tokenId) || seen.has(tokenId)) continue
    seen.add(tokenId)
    const read = readRoll(roll)
    entries.push({
      tokenId,
      initiative: initiative === null ? null : clampInt(initiative, COMBAT_LIMITS.initiative),
      dexterity: clampInt(dexterity, COMBAT_LIMITS.dexterity),
      ...(read ? { roll: read } : {}),
    })
  }
  return entries.slice(0, COMBAT_LIMITS.entries)
}

/** Quem está na vez (`null` = fila vazia ou rolando a iniciativa). */
export function currentTokenId(state: CombatState): number | null {
  if (isRolling(state)) return null
  return state.entries[state.turn]?.tokenId ?? null
}

/** Primeira posição a partir de `from` (inclusive) de quem ainda age (vivo e já rolou), ou `null`. */
function nextActive(entries: CombatEntry[], from: number, isActive: IsActive): number | null {
  for (let i = from; i < entries.length; i++) if (hasRolled(entries[i]!) && isActive(entries[i]!.tokenId)) return i
  return null
}

/** Começo de uma rodada: a vez é do primeiro que ainda age (ou da posição 0, se ninguém age). */
function roundStart(entries: CombatEntry[], round: number, isActive: IsActive): CombatState {
  return { round, turn: nextActive(entries, 0, isActive) ?? 0, entries }
}

/** O Mestre escolheu as peças: rodada 0, todos ainda vão rolar a iniciativa. */
export function rollingCombat(entries: CombatEntry[]): CombatState {
  return { round: 0, turn: 0, entries: entries.slice(0, COMBAT_LIMITS.entries).map((e) => ({ ...e, initiative: null })) }
}

/** Quem ainda não rolou a iniciativa. */
export function pendingEntries(state: CombatState): CombatEntry[] {
  return state.entries.filter((e) => !hasRolled(e))
}

/** Todos rolaram: a fila sai do resultado e começa a rodada 1. */
export function beginCombat(state: CombatState, isActive: IsActive): CombatState {
  return roundStart([...state.entries].sort(compareEntries), 1, isActive)
}

/**
 * Finaliza a ação de quem está na vez: passa para o próximo que ainda age.
 * Se todos já agiram, começa a próxima rodada sozinha.
 */
export function endTurn(state: CombatState, isActive: IsActive): CombatState {
  const next = nextActive(state.entries, state.turn + 1, isActive)
  if (next !== null) return { ...state, turn: next }
  return roundStart(state.entries, state.round + 1, isActive)
}

/** (Mestre) Passa a rodada: quem ainda não agiu fica para a próxima. */
export function nextRound(state: CombatState, isActive: IsActive): CombatState {
  return roundStart(state.entries, state.round + 1, isActive)
}

/** Mantém a vez com a mesma peça depois de a fila mudar. */
function keepCurrent(state: CombatState, entries: CombatEntry[]): CombatState {
  if (isRolling(state)) return { ...state, entries }
  const current = currentTokenId(state)
  const turn = entries.findIndex((e) => e.tokenId === current)
  return { ...state, entries, turn: turn === -1 ? 0 : turn }
}

/**
 * Entra na batalha: na posição do número dela (depois dos que têm mais, ou empatam
 * com DES maior ou igual); quem ainda não rolou vai para o fim. Quem está na vez continua na vez.
 */
export function addEntry(state: CombatState, entry: CombatEntry): CombatState {
  if (state.entries.some((e) => e.tokenId === entry.tokenId) || state.entries.length >= COMBAT_LIMITS.entries) return state
  const at = state.entries.findIndex((e) => compareEntries(entry, e) < 0)
  const entries = [...state.entries]
  entries.splice(at === -1 ? entries.length : at, 0, entry)
  return keepCurrent(state, entries)
}

/**
 * Sai da batalha. Se era a vez dela, a vez passa para o próximo (ou começa a próxima rodada).
 */
export function removeEntry(state: CombatState, tokenId: number, isActive: IsActive): CombatState {
  const index = state.entries.findIndex((e) => e.tokenId === tokenId)
  if (index === -1) return state
  const entries = state.entries.filter((e) => e.tokenId !== tokenId)
  if (isRolling(state) || index !== state.turn) return keepCurrent(state, entries)
  const next = nextActive(entries, index, isActive)
  return next !== null ? { ...state, entries, turn: next } : roundStart(entries, state.round + 1, isActive)
}

/** Tira da fila as peças que não estão mais na cena. */
export function pruneEntries(state: CombatState, existing: Set<number>, isActive: IsActive): CombatState {
  return state.entries.reduce((s, e) => (existing.has(e.tokenId) ? s : removeEntry(s, e.tokenId, isActive)), state)
}

/** (Mestre) Muda a posição na fila (reordenar à mão). Quem está na vez continua na vez. */
export function moveEntry(state: CombatState, tokenId: number, position: number): CombatState {
  const index = state.entries.findIndex((e) => e.tokenId === tokenId)
  if (index === -1) return state
  const entries = [...state.entries]
  const [entry] = entries.splice(index, 1)
  entries.splice(Math.min(Math.max(Math.round(position), 0), entries.length), 0, entry!)
  return keepCurrent(state, entries)
}

/**
 * A peça rolou a iniciativa: guarda o resultado e, com a batalha andando, ela vai para a
 * posição do resultado (a vez continua com quem estava). Rolando, a ordem sai no fim.
 */
export function recordInitiative(state: CombatState, tokenId: number, initiative: number, roll: InitiativeRoll): CombatState {
  const entry = state.entries.find((e) => e.tokenId === tokenId)
  if (!entry) return state
  const rolled: CombatEntry = { ...entry, initiative: clampInt(initiative, COMBAT_LIMITS.initiative), roll }
  if (isRolling(state)) return { ...state, entries: state.entries.map((e) => (e.tokenId === tokenId ? rolled : e)) }
  const others = keepCurrent(state, state.entries.filter((e) => e.tokenId !== tokenId))
  return keepCurrent(state, addEntry(others, rolled).entries)
}

/** A vez mudou de dono (ou a rodada virou)? Então começa o turno de alguém. */
export function turnChanged(before: CombatState, after: CombatState): boolean {
  return before.round !== after.round || currentTokenId(before) !== currentTokenId(after)
}

/** Textos do chat. */
export const combatMessages = {
  rolling: (attribute: string | null) => `Rolem a iniciativa${attribute ? ` (teste de ${attribute})` : ''}. A batalha começa quando todos rolarem.`,
  started: (first: string | null) => `A batalha começou. Rodada 1${first ? `: vez de ${first}` : ''}.`,
  round: (round: number, first: string | null) => `Rodada ${round}${first ? `: vez de ${first}` : ''}.`,
  ended: (round: number) => `A batalha terminou${round > 1 ? ` depois de ${round} rodadas` : ''}.`,
  expired: (token: string, effects: string[]) => `${token}: ${effects.join(', ')} ${effects.length > 1 ? 'acabaram' : 'acabou'}.`,
  skipped: (token: string, effect: string) => `${token} perde a vez (${effect}).`,
}
