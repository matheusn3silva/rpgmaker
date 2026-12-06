/**
 * Batalha na Mesa (o que a tela precisa): fila de iniciativa, rodada e de quem é a vez.
 * Quem decide é o servidor (`tables/domain/initiative.ts`); aqui é para mostrar e liberar botões.
 *
 * Regras do autor: a ordem vem da Iniciativa da ficha (empate: maior DES; criaturas: o Mestre
 * digita); 1 rodada = todos agiram (vira sozinha depois do último); peça morta fica na fila,
 * mas a vez pula por ela; efeitos por turno agem no início do turno do alvo.
 */
import type { BoardCombat, BoardToken } from '@/types/table.types'

export const COMBAT_LIMITS = { entries: 60, initiative: 999 } as const

export interface Combatant {
  token: BoardToken
  initiative: number
  /** Posição na fila (0 = primeiro). */
  position: number
  /** Está na vez. */
  current: boolean
}

/** Fila com as peças que ainda estão no tabuleiro, na ordem em que agem. */
export function combatants(combat: BoardCombat, tokens: BoardToken[]): Combatant[] {
  const byId = new Map(tokens.map((t) => [t.id, t]))
  return combat.entries
    .filter((e) => byId.has(e.tokenId))
    .map((e, position) => ({ token: byId.get(e.tokenId)!, initiative: e.initiative, position, current: e.tokenId === combat.currentTokenId }))
}

/** Peça que está na vez (`null` = ninguém, ou ela saiu do tabuleiro). */
export function currentCombatant(combat: BoardCombat | null, tokens: BoardToken[]): BoardToken | null {
  if (!combat || combat.currentTokenId === null) return null
  return tokens.find((t) => t.id === combat.currentTokenId) ?? null
}

/** Pode finalizar a ação? Quem controla a peça da vez (o dono ou o Mestre). */
export function canEndTurn(combat: BoardCombat | null, tokens: BoardToken[], canControl: (token: BoardToken) => boolean): boolean {
  const current = currentCombatant(combat, tokens)
  return !!current && canControl(current)
}

/** Peças do tabuleiro fora da batalha (o Mestre pode pôr). */
export function outsideBattle(combat: BoardCombat, tokens: BoardToken[]): BoardToken[] {
  const inside = new Set(combat.entries.map((e) => e.tokenId))
  return tokens.filter((t) => !inside.has(t.id))
}

/** Peças que entram ao começar (as vivas; o Mestre pode mudar a escolha). */
export function defaultCombatants(tokens: BoardToken[]): number[] {
  return tokens.filter((t) => !t.dead).map((t) => t.id)
}

/** Iniciativa digitada: inteiro dentro do limite, ou `null`. */
export function initiativeValue(value: unknown): number | null {
  const text = String(value ?? '').trim()
  if (!text) return null
  const n = Number(text)
  if (!Number.isFinite(n)) return null
  const rounded = Math.round(n)
  return Math.abs(rounded) <= COMBAT_LIMITS.initiative ? rounded : null
}

/** "Rodada 2 · Vez de Iris". */
export function battleStatus(combat: BoardCombat, tokens: BoardToken[]): string {
  const current = currentCombatant(combat, tokens)
  return `Rodada ${combat.round}${current ? ` · Vez de ${current.name}` : ''}`
}

/**
 * A vez acabou de chegar numa peça minha (para avisar "Sua vez!")? Só quando a vez muda
 * (ou a rodada vira) e a peça nova é do jogador (o Mestre não precisa do aviso).
 */
export function myTurnStarted(
  before: BoardCombat | null,
  after: BoardCombat | null,
  tokens: BoardToken[],
  myId: number | undefined,
): BoardToken | null {
  if (!after || after.currentTokenId === null || myId === undefined) return null
  if (before && before.currentTokenId === after.currentTokenId && before.round === after.round) return null
  const token = tokens.find((t) => t.id === after.currentTokenId)
  return token && token.ownerId === myId ? token : null
}
