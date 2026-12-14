import type { Point } from '@/domain/board'
import type { FogBrush, FogRect, FogShape } from '@/types/table.types'

/**
 * Névoa de guerra (espelho de \`tables/domain/scene-rules.ts\` no backend).
 * Cobre a cena inteira; o Mestre revela ou cobre de novo retângulos de casas ou
 * pinceladas redondas, em ordem (a última vale onde elas se cruzam).
 */
export const FOG_LIMITS = {
  rects: 300,
  side: 1000,
  board: 10_000,
  brushPoints: 400,
  brushTotal: 20_000,
  brushRadius: { min: 0.5, max: 10 },
} as const

/** Tamanhos do pincel (raio em casas). */
export const FOG_BRUSHES = [
  { r: 0.5, label: 'Pequeno' },
  { r: 1.5, label: 'Médio' },
  { r: 3, label: 'Grande' },
] as const

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const round2 = (n: number) => Math.round(n * 100) / 100

export function isBrush(shape: FogShape): shape is FogBrush {
  return (shape as FogBrush).shape === 'brush'
}

/** Cantos em casas inteiras, largura/altura positivas (um toque vale uma casa). */
export function normalizeFogRect(rect: FogRect): FogRect {
  const x0 = Math.floor(Math.min(rect.x, rect.x + rect.w))
  const y0 = Math.floor(Math.min(rect.y, rect.y + rect.h))
  const x1 = Math.ceil(Math.max(rect.x, rect.x + rect.w))
  const y1 = Math.ceil(Math.max(rect.y, rect.y + rect.h))
  return {
    x: clamp(x0, -FOG_LIMITS.board, FOG_LIMITS.board),
    y: clamp(y0, -FOG_LIMITS.board, FOG_LIMITS.board),
    w: clamp(Math.max(1, x1 - x0), 1, FOG_LIMITS.side),
    h: clamp(Math.max(1, y1 - y0), 1, FOG_LIMITS.side),
    reveal: rect.reveal,
  }
}

/** Pincelada como o servidor guarda: pontos arredondados a 1/100 de casa, sem repetidos seguidos. `null` = vazia. */
export function normalizeFogBrush(brush: Omit<FogBrush, 'shape'>): FogBrush | null {
  const { min, max } = FOG_LIMITS.brushRadius
  const r = round2(clamp(Number.isFinite(brush.r) ? brush.r : min, min, max))
  const points: number[] = []
  for (let i = 0; i + 1 < brush.points.length && points.length < FOG_LIMITS.brushPoints * 2; i += 2) {
    const x = brush.points[i]!
    const y = brush.points[i + 1]!
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    const px = round2(clamp(x, -FOG_LIMITS.board, FOG_LIMITS.board))
    const py = round2(clamp(y, -FOG_LIMITS.board, FOG_LIMITS.board))
    if (points.length && points[points.length - 2] === px && points[points.length - 1] === py) continue
    points.push(px, py)
  }
  return points.length ? { shape: 'brush', points, r, reveal: brush.reveal } : null
}

/** Retângulo arrastado na tela (pontos do tabuleiro, em casas) → retângulo de casas inteiras. */
export function fogRectFromDrag(a: Point, b: Point, reveal: boolean): FogRect {
  return normalizeFogRect({ x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y, reveal })
}

/**
 * Pincelada em andamento: junta o ponto se ele estiver longe o bastante do último
 * (o traço fica liso sem guardar centenas de pontos). Devolve a mesma lista se não juntou.
 */
export function addBrushPoint(points: number[], p: Point, r: number): number[] {
  if (points.length >= FOG_LIMITS.brushPoints * 2) return points
  const n = points.length
  if (n >= 2) {
    const spacing = Math.max(0.2, r * 0.35)
    if (Math.hypot(p.x - points[n - 2]!, p.y - points[n - 1]!) < spacing) return points
  }
  return [...points, round2(p.x), round2(p.y)]
}

/** Caixa (em casas) que contém a forma inteira. */
export function fogBounds(shape: FogShape): Omit<FogRect, 'reveal'> {
  if (!isBrush(shape)) return { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (let i = 0; i < shape.points.length; i += 2) {
    x0 = Math.min(x0, shape.points[i]!)
    x1 = Math.max(x1, shape.points[i]!)
    y0 = Math.min(y0, shape.points[i + 1]!)
    y1 = Math.max(y1, shape.points[i + 1]!)
  }
  return { x: x0 - shape.r, y: y0 - shape.r, w: x1 - x0 + 2 * shape.r, h: y1 - y0 + 2 * shape.r }
}

function covers(outer: Omit<FogRect, 'reveal'>, inner: Omit<FogRect, 'reveal'>): boolean {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
}

/** Junta uma forma à névoa, como o servidor faz (para mostrar na hora, antes da resposta). */
export function pushFogShape(shapes: FogShape[], shape: FogShape): FogShape[] {
  const next = isBrush(shape) ? normalizeFogBrush(shape) : normalizeFogRect(shape)
  if (!next) return shapes
  const kept = isBrush(next) ? shapes : shapes.filter((s) => !covers(next, fogBounds(s)))
  if (!next.reveal && !kept.some((s) => s.reveal)) return kept
  return [...kept, next]
}

/** Distância do ponto ao segmento a–b. */
export function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  const t = len2 === 0 ? 0 : clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len2, 0, 1)
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** O ponto (em casas, pode ser fracionado) está dentro da forma? */
export function shapeContains(shape: FogShape, p: Point): boolean {
  if (!isBrush(shape)) return p.x >= shape.x && p.x < shape.x + shape.w && p.y >= shape.y && p.y < shape.y + shape.h
  const pts = shape.points
  for (let i = 0; i < pts.length; i += 2) {
    const a = { x: pts[i]!, y: pts[i + 1]! }
    const b = i + 3 < pts.length ? { x: pts[i + 2]!, y: pts[i + 3]! } : a
    if (distanceToSegment(p, a, b) <= shape.r) return true
  }
  return false
}

/** O ponto está coberto pela névoa? (a última forma que passa por ele decide) */
export function isPointFogged(p: Point, shapes: FogShape[]): boolean {
  let fogged = true
  for (const s of shapes) if (shapeContains(s, p)) fogged = !s.reveal
  return fogged
}

/** A casa está coberta pela névoa? (vale o centro da casa) */
export function isFogged(cell: Point, shapes: FogShape[]): boolean {
  return isPointFogged({ x: cell.x + 0.5, y: cell.y + 0.5 }, shapes)
}

/**
 * Raio de visão da peça na névoa, em casas a partir do centro. Sem visão própria,
 * o jogador vê só a peça (um pouco além da borda).
 */
export function visionRadius(token: { size: number; vision: number | null }): number {
  return token.vision ? token.size / 2 + token.vision : token.size * 0.75
}

/** Visão da peça em texto ("6 casas (9 m)"; sem visão: "Só a peça"). */
export function visionLabel(vision: number | null, metersPerCell: number): string {
  if (!vision) return 'Só a peça'
  const meters = String(Math.round(vision * metersPerCell * 10) / 10).replace('.', ',')
  return `${vision} ${vision === 1 ? 'casa' : 'casas'} (${meters} m)`
}

/** Limites do raio de visão (igual ao servidor). */
export const TOKEN_VISION = { min: 1, max: 60 } as const

/**
 * Escolhas prontas da visão no cartão da peça (pedido do autor em 2026-12-13, no lugar
 * do − e +): só a peça e os raios mais usados, em casas. Outro valor vai no campo ao lado.
 */
export const VISION_CHOICES: readonly (number | null)[] = [null, 2, 4, 6, 8, 12, 20]

/**
 * Raio digitado no campo "Outro": vazio ou 0 = só a peça (`null`); inteiro de 1 a 60 =
 * esse raio; qualquer outra coisa = `undefined` (não muda nada).
 */
export function typedVision(value: unknown): number | null | undefined {
  const text = String(value ?? '').trim()
  if (text === '' || Number(text) === 0) return null
  const n = Number(text)
  return Number.isInteger(n) && n >= TOKEN_VISION.min && n <= TOKEN_VISION.max ? n : undefined
}
