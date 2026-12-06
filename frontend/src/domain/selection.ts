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
