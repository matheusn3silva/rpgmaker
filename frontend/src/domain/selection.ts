/**
 * Seleção de várias peças, como no Windows (regras puras):
 *  - Ctrl/Shift + clique (ou o modo "Selecionar várias", no celular) põe ou tira uma peça;
 *  - Ctrl/Shift + arrastar no vazio desenha um retângulo e seleciona o que estiver dentro;
 *  - arrastar uma peça selecionada leva todas juntas (mesmo deslocamento).
 * O servidor confere de novo (`tables/domain/group-move.ts`); aqui é só para mostrar na hora.
 */
import { overlaps, type Cell, type Point } from './board'

export interface Placed extends Cell {
  id: number
  size: number
}

export interface TokenMove extends Cell {
  id: number
}

/** Igual ao servidor: no máximo 50 peças por movimento. */
export const GROUP_MOVE_LIMIT = 50

/** Põe ou tira a peça da seleção (a ordem de escolha fica). */
export function toggleInSelection(selection: readonly number[], id: number): number[] {
  return selection.includes(id) ? selection.filter((s) => s !== id) : [...selection, id]
}

/** Peças com o centro dentro do retângulo (de `a` até `b`, em casas, em qualquer direção). */
export function tokensInRect(tokens: readonly Placed[], a: Point, b: Point): number[] {
  const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)]
  const [y0, y1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)]
  return tokens
    .filter((t) => {
      const cx = t.x + t.size / 2
      const cy = t.y + t.size / 2
      return cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1
    })
    .map((t) => t.id)
}

/** Casas novas de cada peça do grupo (todas andam o mesmo `delta`). */
export function groupMoves(tokens: readonly Placed[], ids: readonly number[], delta: Cell): TokenMove[] {
  return tokens.filter((t) => ids.includes(t.id)).map((t) => ({ id: t.id, x: t.x + delta.x, y: t.y + delta.y }))
}

/** O grupo bate em alguma peça que fica parada (ou uma do grupo em outra)? */
export function groupMoveBlocked(moves: readonly TokenMove[], tokens: readonly Placed[]): boolean {
  const moving = new Set(moves.map((m) => m.id))
  const sizeOf = new Map(tokens.map((t) => [t.id, t.size]))
  const finals = moves.map((m) => ({ ...m, size: sizeOf.get(m.id) ?? 1 }))
  const staying = tokens.filter((t) => !moving.has(t.id))
  return finals.some((area, i) => staying.some((t) => overlaps(area, t)) || finals.some((other, j) => j !== i && overlaps(area, other)))
}

// ── Toque duplo e Ctrl+C / Ctrl+V (pedido do autor em 2026-12-14) ──

/** Tempo máximo entre os dois toques de um toque duplo (abre a Ficha da peça). */
export const DOUBLE_TAP_MS = 350

/** Um toque (ou clique) numa peça. */
export interface TokenTap {
  id: number
  /** Quando foi (ms). */
  at: number
}

/** O toque de agora fecha um toque duplo (a mesma peça, a tempo)? */
export function isDoubleTap(last: TokenTap | null, now: TokenTap, gap = DOUBLE_TAP_MS): boolean {
  if (!last || last.id !== now.id) return false
  const elapsed = now.at - last.at
  return elapsed >= 0 && elapsed <= gap
}

/** Ctrl+C / Ctrl+V (Cmd no Mac), sem Shift nem Alt: copiar e colar (duplicar) peças. */
export function copyPasteShortcut(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>): 'copy' | 'paste' | null {
  if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return null
  const key = event.key.toLowerCase()
  return key === 'c' ? 'copy' : key === 'v' ? 'paste' : null
}

/**
 * Peças que o Ctrl+V duplica: as copiadas que ainda estão no tabuleiro (da cena que você vê)
 * e que você controla, na ordem em que foram escolhidas.
 */
export function tokensToPaste<T extends { id: number }>(copied: readonly number[], tokens: readonly T[], canControl: (token: T) => boolean): T[] {
  return copied.map((id) => tokens.find((t) => t.id === id)).filter((t): t is T => !!t && canControl(t))
}
