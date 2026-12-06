/**
 * Régua do tabuleiro (como no Owlbear). Ela liga o centro de uma casa ao de outra e
 * mede em casas, contando a diagonal como 1 casa (igual ao movimento das peças).
 * Não é salva: enquanto alguém mede, os outros veem a linha pelo WebSocket.
 */
import { cellAt, type Point } from './board'

/** Quantos metros vale uma casa (as habilidades falam em metros; a confirmar com o autor). */
export const METERS_PER_CELL = 1.5

export interface RulerLine {
  sceneId: number
  from: Point
  to: Point
}

/** Centro da casa onde o ponto está. */
export function cellCenter(point: Point): Point {
  const cell = cellAt(point)
  return { x: cell.x + 0.5, y: cell.y + 0.5 }
}

/** Distância em casas entre dois pontos (a diagonal conta como 1 casa). */
export function rulerCells(from: Point, to: Point): number {
  return Math.max(Math.abs(Math.round(to.x - from.x)), Math.abs(Math.round(to.y - from.y)))
}

/** Texto da régua: "3 casas · 4,5 m". */
export function formatDistance(cells: number): string {
  const meters = (cells * METERS_PER_CELL).toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  return `${cells} ${cells === 1 ? 'casa' : 'casas'} · ${meters} m`
}

/** As duas réguas ligam os mesmos pontos? (só manda pelo WebSocket quando muda de casa) */
export function sameRuler(a: { from: Point; to: Point } | null, b: { from: Point; to: Point } | null): boolean {
  if (!a || !b) return a === b
  return a.from.x === b.from.x && a.from.y === b.from.y && a.to.x === b.to.x && a.to.y === b.to.y
}
