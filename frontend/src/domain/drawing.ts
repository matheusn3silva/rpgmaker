/**
 * Desenhos no tabuleiro (puros, sem Vue). Pontos em casas, como as peças:
 * o desenho acompanha o zoom e o arrastar da tela.
 */
import type { BoardDrawing, DrawingShape } from '@/types/table.types'
import type { Point } from './board'

/** Cores que aparecem bem nos dois temas, um pouco dessaturadas para não cansar a vista. */
export const DRAW_COLORS = [
  { value: '#cc625c', label: 'Vermelho' },
  { value: '#d49a48', label: 'Laranja' },
  { value: '#5e9a63', label: 'Verde' },
  { value: '#5a8bbd', label: 'Azul' },
  { value: '#8a6db3', label: 'Roxo' },
  { value: '#8d949b', label: 'Cinza' },
] as const

/** Espessuras, em casas. */
export const DRAW_WIDTHS = [
  { value: 0.06, label: 'Fino' },
  { value: 0.12, label: 'Médio' },
  { value: 0.25, label: 'Grosso' },
] as const

export const DRAW_SHAPES: { value: DrawingShape; label: string }[] = [
  { value: 'free', label: 'Traço livre' },
  { value: 'line', label: 'Linha' },
  { value: 'rect', label: 'Retângulo' },
  { value: 'circle', label: 'Círculo (área)' },
]

/** Limite de pontos de um traço livre (igual ao servidor). */
export const MAX_FREE_POINTS = 2000

/** Tira pontos colados demais (o traço fica leve sem mudar de forma). */
export function simplifyPath(points: Point[], minDistance: number): Point[] {
  if (points.length <= 2) return points
  const kept: Point[] = [points[0]!]
  for (const p of points.slice(1, -1)) {
    const last = kept[kept.length - 1]!
    if (Math.hypot(p.x - last.x, p.y - last.y) >= minDistance) kept.push(p)
  }
  kept.push(points[points.length - 1]!)
  return kept.slice(0, MAX_FREE_POINTS)
}

export function flatten(points: Point[]): number[] {
  return points.flatMap((p) => [p.x, p.y])
}

export function toPoints(flat: number[]): Point[] {
  const out: Point[] = []
  for (let i = 0; i + 1 < flat.length; i += 2) out.push({ x: flat[i]!, y: flat[i + 1]! })
  return out
}

/** Distância de um ponto até o segmento AB. */
export function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSq = dx * dx + dy * dy
  const t = lengthSq === 0 ? 0 : Math.min(Math.max(((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq, 0), 1)
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** Raio do círculo: do centro (1º ponto) até a borda (2º ponto). */
export function circleRadius(points: number[]): number {
  const [cx = 0, cy = 0, ex = 0, ey = 0] = points
  return Math.hypot(ex - cx, ey - cy)
}

/**
 * O ponto acerta o desenho? Traços e linhas: perto do traço.
 * Retângulos e círculos (preenchidos): dentro da forma ou perto da borda.
 */
export function hitsDrawing(drawing: Pick<BoardDrawing, 'shape' | 'points' | 'width'>, p: Point, tolerance: number): boolean {
  const reach = tolerance + drawing.width / 2
  const pts = toPoints(drawing.points)
  if (drawing.shape === 'rect') {
    const [a, b] = pts
    if (!a || !b) return false
    const [minX, maxX] = [Math.min(a.x, b.x) - reach, Math.max(a.x, b.x) + reach]
    const [minY, maxY] = [Math.min(a.y, b.y) - reach, Math.max(a.y, b.y) + reach]
    return p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY
  }
  if (drawing.shape === 'circle') {
    const center = pts[0]
    if (!center) return false
    return Math.hypot(p.x - center.x, p.y - center.y) <= circleRadius(drawing.points) + reach
  }
  for (let i = 0; i + 1 < pts.length; i++) {
    if (distanceToSegment(p, pts[i]!, pts[i + 1]!) <= reach) return true
  }
  return false
}

/** Desenho de cima (o mais recente) sob o ponto, entre os que o usuário pode apagar. */
export function drawingAt<T extends Pick<BoardDrawing, 'shape' | 'points' | 'width'>>(
  drawings: T[],
  p: Point,
  tolerance: number,
): T | null {
  for (let i = drawings.length - 1; i >= 0; i--) {
    if (hitsDrawing(drawings[i]!, p, tolerance)) return drawings[i]!
  }
  return null
}

/** Mestre apaga qualquer desenho; o Jogador, só os seus. */
export function canEraseDrawing(isMaster: boolean, drawing: Pick<BoardDrawing, 'authorId'>, userId: number | undefined) {
  return isMaster || drawing.authorId === userId
}
