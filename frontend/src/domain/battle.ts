/**
 * Batalha na Mesa (o que a tela precisa): rolagem da iniciativa, fila, rodada e de quem é a vez.
 * Quem decide é o servidor (`tables/domain/initiative.ts`); aqui é para mostrar e liberar botões.
 *
 * Regras do autor (2026-12-12): a iniciativa é um **teste** (no RPG Maker, de DES; cada sistema
 * escolhe o atributo). O Mestre escolhe as peças, cada um rola a da sua (o Mestre, a das
 * criaturas) e, quando todos com a mesa aberta rolaram, a ordem sai sozinha: Crítico > Extremo >
 * Bom > Normal > Fracasso > Desastre; empate, o maior dado. 1 rodada = todos agiram (vira sozinha
 * depois do último); peça morta fica na fila, mas a vez pula por ela; efeitos por turno agem no
 * início do turno do alvo.
 */
import { chatColorOf, type ChatColor } from '@/domain/chat-colors'
import type { TestOutcome, TestRule } from '@/domain/test-rules'
import type { BoardCombat, BoardToken, InitiativeRoll } from '@/types/table.types'

export const COMBAT_LIMITS = { entries: 60 } as const

/** Tipo da peça na batalha: personagem (de um jogador ou do Mestre), NPC ou criatura. */
export type CombatantKind = 'character' | 'npc' | 'creature'

export function combatantKind(token: Pick<BoardToken, 'character' | 'npc'>): CombatantKind {
  if (token.character) return 'character'
  return token.npc ? 'npc' : 'creature'
}

export const COMBATANT_KIND_LABELS: Record<CombatantKind, string> = { character: 'Personagem', npc: 'NPC', creature: 'Criatura' }

/**
 * Cor da peça na fila da batalha (pedido do autor em 2026-12-14): o personagem na cor de quem
 * é dono dele (a mesma do chat; o Mestre, dourado), a criatura em vermelho e o NPC em laranja.
 */
export function combatantColor(token: Pick<BoardToken, 'character' | 'npc' | 'ownerId'>, colors: Map<number, ChatColor>): string {
  const kind = combatantKind(token)
  if (kind === 'creature') return 'var(--c-danger)'
  if (kind === 'npc') return 'var(--c-ember)'
  return chatColorOf(colors, token.ownerId)
}

export interface Combatant {
  token: BoardToken
  /** Já rolou a iniciativa. */
  rolled: boolean
  /** O teste (`null` = ainda não rolou, ou fila antiga). */
  roll: InitiativeRoll | null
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
    .map((e, position) => ({ token: byId.get(e.tokenId)!, rolled: e.rolled, roll: e.roll, position, current: e.tokenId === combat.currentTokenId }))
}

/** Nomes curtos dos níveis (cabem na linha da fila). */
const SHORT_OUTCOMES: Record<TestOutcome, string> = {
  CRITICO: 'Crítico',
  EXTREMO: 'Extremo',
  BOM: 'Bom',
  NORMAL: 'Normal',
  SUCESSO: 'Sucesso',
  PARCIAL: 'Com custo',
  FRACASSO: 'Fracasso',
  DESASTRE: 'Desastre',
}

/** Regras em que a ordem sai do nível do teste (nas outras, do total). */
const BY_LEVEL: readonly TestRule[] = ['D20_TABELA', 'D100_ABAIXO']

/**
 * Resultado da iniciativa para a fila: "Bom · 17" (nível e dado, no RPG Maker e no d100) ou
 * o total (nas regras sem níveis). `null` = ainda não rolou.
 */
export function rollLabel(c: Pick<Combatant, 'rolled' | 'roll'>, rule: TestRule): string | null {
  if (!c.rolled) return null
  if (!c.roll) return '—'
  if (c.roll.outcome && BY_LEVEL.includes(rule)) return `${SHORT_OUTCOMES[c.roll.outcome]} · ${c.roll.natural}`
  return String(c.roll.total)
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

/**
 * Minhas peças que ainda precisam rolar a iniciativa (vivas; as mortas, o servidor rola).
 * Vale para o jogador e para o Mestre (as criaturas são dele).
 */
export function myPendingRolls(combat: BoardCombat | null, tokens: BoardToken[], myId: number | undefined): BoardToken[] {
  if (!combat || myId === undefined) return []
  const pending = new Set(combat.entries.filter((e) => !e.rolled).map((e) => e.tokenId))
  return tokens.filter((t) => pending.has(t.id) && t.ownerId === myId && !t.dead)
}

/**
 * O pedido de rolagem acabou de chegar para mim (para avisar "Role a iniciativa")? Só quando
 * aparece uma peça minha para rolar que antes não estava esperando.
 */
export function initiativeAsked(before: BoardCombat | null, after: BoardCombat | null, tokens: BoardToken[], myId: number | undefined): BoardToken[] {
  const waitingBefore = new Set(myPendingRolls(before, tokens, myId).map((t) => t.id))
  return myPendingRolls(after, tokens, myId).filter((t) => !waitingBefore.has(t.id))
}

/** "Rodada 2" ou, rolando a iniciativa, "Iniciativa: 2 de 4 rolaram". */
export function battleStatus(combat: BoardCombat, tokens: BoardToken[]): string {
  if (combat.rolling) {
    const list = combatants(combat, tokens)
    return `Iniciativa: ${list.filter((c) => c.rolled).length} de ${list.length} rolaram`
  }
  // Só a rodada (pedido do autor em 2026-12-24): de quem é a vez fica no HUD de Vida e na dica
  return `Rodada ${combat.round}`
}

/** "Vez de Iris" (a dica da barra da batalha); `null` rolando a iniciativa ou sem ninguém na vez. */
export function battleTurnLabel(combat: BoardCombat, tokens: BoardToken[]): string | null {
  if (combat.rolling) return null
  const current = currentCombatant(combat, tokens)
  return current ? `Vez de ${current.name}` : null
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
