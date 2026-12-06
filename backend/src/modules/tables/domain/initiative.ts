/**
 * Batalha na Mesa (regras puras): fila de iniciativa, turnos e rodadas.
 *
 * Decisões do autor (2026-12-05):
 * - a ordem vem da **Iniciativa da ficha**; empate: maior **DES**. Criaturas não têm
 *   Iniciativa: o Mestre digita. O Mestre também pode reordenar à mão;
 * - **1 rodada = todos os combatentes agiram**: quando o último finaliza a ação,
 *   a próxima rodada começa sozinha. O Mestre também pode passar a rodada;
 * - peças mortas ficam na fila (podem reviver), mas a vez pula por elas.
 */

export interface CombatEntry {
  tokenId: number
  initiative: number
  /** Desempate (DES da ficha; criaturas: 0). */
  dexterity: number
}

export interface CombatState {
  /** Rodada atual (começa em 1). */
  round: number
  /** Posição na fila de quem está na vez. */
  turn: number
  /** Fila, na ordem em que agem. */
  entries: CombatEntry[]
}

export const COMBAT_LIMITS = {
  /** Combatentes numa batalha. */
  entries: 60,
  /** Iniciativa, para cada lado. */
  initiative: 999,
} as const

/** A peça ainda age? (peça morta: a vez pula por ela) */
export type IsActive = (tokenId: number) => boolean

const clampInt = (value: unknown, limit: number) => {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 0
  return Math.min(Math.max(n, -limit), limit)
}

/** Ordem da fila: maior Iniciativa primeiro; empate, maior DES. */
export function compareEntries(a: CombatEntry, b: CombatEntry): number {
  return b.initiative - a.initiative || b.dexterity - a.dexterity
}

/** Lê a fila do banco (JSON): sem repetidos, números dentro dos limites. */
export function readEntries(json: unknown): CombatEntry[] {
  if (!Array.isArray(json)) return []
  const seen = new Set<number>()
  const entries: CombatEntry[] = []
  for (const raw of json) {
    if (!raw || typeof raw !== 'object') continue
    const { tokenId, initiative, dexterity } = raw as Record<string, unknown>
    if (typeof tokenId !== 'number' || !Number.isInteger(tokenId) || seen.has(tokenId)) continue
    seen.add(tokenId)
    entries.push({ tokenId, initiative: clampInt(initiative, COMBAT_LIMITS.initiative), dexterity: clampInt(dexterity, COMBAT_LIMITS.initiative) })
  }
  return entries.slice(0, COMBAT_LIMITS.entries)
}

/** Quem está na vez (`null` = fila vazia). */
export function currentTokenId(state: CombatState): number | null {
  return state.entries[state.turn]?.tokenId ?? null
}

/** Primeira posição a partir de `from` (inclusive) de quem ainda age, ou `null`. */
function nextActive(entries: CombatEntry[], from: number, isActive: IsActive): number | null {
  for (let i = from; i < entries.length; i++) if (isActive(entries[i]!.tokenId)) return i
  return null
}

/** Começo de uma rodada: a vez é do primeiro que ainda age (ou da posição 0, se ninguém age). */
function roundStart(entries: CombatEntry[], round: number, isActive: IsActive): CombatState {
  return { round, turn: nextActive(entries, 0, isActive) ?? 0, entries }
}

/** Começa a batalha: fila em ordem de Iniciativa (empate: DES), rodada 1. */
export function startCombat(entries: CombatEntry[], isActive: IsActive): CombatState {
  return roundStart([...entries].sort(compareEntries).slice(0, COMBAT_LIMITS.entries), 1, isActive)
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
  const current = currentTokenId(state)
  const turn = entries.findIndex((e) => e.tokenId === current)
  return { ...state, entries, turn: turn === -1 ? 0 : turn }
}

/**
 * Entra na batalha: na posição da Iniciativa dela (depois dos que têm mais, ou empatam
 * com DES maior ou igual). Quem está na vez continua na vez.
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
  if (index !== state.turn) return keepCurrent(state, entries)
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

/** (Mestre) Muda a Iniciativa: a peça vai para a posição do novo valor; o resto da fila fica igual. */
export function setInitiative(state: CombatState, tokenId: number, initiative: number): CombatState {
  const entry = state.entries.find((e) => e.tokenId === tokenId)
  if (!entry) return state
  const others = keepCurrent(state, state.entries.filter((e) => e.tokenId !== tokenId))
  const placed = addEntry({ ...others, entries: others.entries }, { ...entry, initiative: clampInt(initiative, COMBAT_LIMITS.initiative) })
  // Se era a vez dela, continua sendo
  return currentTokenId(state) === tokenId ? keepCurrent(state, placed.entries) : placed
}

/** A vez mudou de dono (ou a rodada virou)? Então começa o turno de alguém. */
export function turnChanged(before: CombatState, after: CombatState): boolean {
  return before.round !== after.round || currentTokenId(before) !== currentTokenId(after)
}

/** Textos do chat. */
export const combatMessages = {
  started: (first: string | null) => `A batalha começou. Rodada 1${first ? `: vez de ${first}` : ''}.`,
  round: (round: number, first: string | null) => `Rodada ${round}${first ? `: vez de ${first}` : ''}.`,
  ended: (round: number) => `A batalha terminou${round > 1 ? ` depois de ${round} rodadas` : ''}.`,
  expired: (token: string, effects: string[]) => `${token}: ${effects.join(', ')} ${effects.length > 1 ? 'acabaram' : 'acabou'}.`,
}
