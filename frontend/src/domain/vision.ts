import type { Point } from '@/domain/board'
import { distanceToSegment } from '@/domain/fog'
import type { Wall } from '@/types/table.types'

/**
 * Linha de visão na névoa: o que cada peça enxerga, com as paredes do Mestre
 * bloqueando, e a penumbra (o que o jogador já viu). Tudo calculado no navegador
 * a partir das paredes que o servidor manda (espelho de \`walls.ts\` e
 * \`explored.ts\` no backend).
 */
export const WALL_LIMITS = { perScene: 1000, perRequest: 50, length: 200 } as const
export const EXPLORED_LIMITS = { spansPerRequest: 3000, spans: 10_000 } as const
/** Raios lançados em volta da peça (o contorno do círculo de visão). */
const CIRCLE_RAYS = 72

export type Segment = Pick<Wall, 'x1' | 'y1' | 'x2' | 'y2'>

/** Encaixa na meia casa mais próxima (as pontas das paredes). */
export function snapHalf(n: number): number {
  return Math.round(n * 2) / 2
}

/** Parede arrastada de `a` até `b`, com as pontas encaixadas. `null` = sem comprimento ou comprida demais. */
export function wallFromDrag(a: Point, b: Point): Segment | null {
  const wall = { x1: snapHalf(a.x), y1: snapHalf(a.y), x2: snapHalf(b.x), y2: snapHalf(b.y) }
  const length = Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1)
  return length === 0 || length > WALL_LIMITS.length ? null : wall
}

/** Parede mais perto do ponto, até `tolerance` casas (para apagar com um toque). */
export function wallAt(walls: Wall[], p: Point, tolerance: number): Wall | null {
  let best: Wall | null = null
  let bestDistance = tolerance
  for (const w of walls) {
    const d = distanceToSegment(p, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 })
    if (d <= bestDistance) {
      best = w
      bestDistance = d
    }
  }
  return best
}

/** Distância até a primeira parede na direção (dx, dy), ou `max` se nenhuma bloqueia antes. */
function castRay(o: Point, dx: number, dy: number, max: number, walls: Segment[]): number {
  let t = max
  for (const w of walls) {
    const ex = w.x2 - w.x1
    const ey = w.y2 - w.y1
    const denom = dx * ey - dy * ex
    if (Math.abs(denom) < 1e-12) continue
    const ax = w.x1 - o.x
    const ay = w.y1 - o.y
    const hit = (ax * ey - ay * ex) / denom
    const u = (ax * dy - ay * dx) / denom
    if (hit >= 0 && hit < t && u >= 0 && u <= 1) t = hit
  }
  return t
}

/**
 * Área que uma peça enxerga: um círculo de raio `radius` em volta de `o`, cortado
 * pelas paredes (polígono em casas, em volta do centro, em ordem de ângulo).
 * Além dos raios do círculo, lança raios rentes às pontas das paredes, para os
 * cantos ficarem certos.
 */
export function visibilityPolygon(o: Point, radius: number, walls: Segment[]): Point[] {
  const near = walls.filter((w) => distanceToSegment(o, { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }) < radius)
  const angles: number[] = []
  for (let i = 0; i < CIRCLE_RAYS; i++) angles.push((i / CIRCLE_RAYS) * Math.PI * 2)
  for (const w of near) {
    for (const [x, y] of [
      [w.x1, w.y1],
      [w.x2, w.y2],
    ] as const) {
      if (Math.hypot(x - o.x, y - o.y) > radius) continue
      const a = Math.atan2(y - o.y, x - o.x)
      angles.push(a - 1e-4, a, a + 1e-4)
    }
  }
  const normalized = angles.map((a) => (a < 0 ? a + Math.PI * 2 : a)).sort((a, b) => a - b)
  return normalized.map((a) => {
    const dx = Math.cos(a)
    const dy = Math.sin(a)
    const t = castRay(o, dx, dy, radius, near)
    return { x: o.x + dx * t, y: o.y + dy * t }
  })
}

/** O ponto está dentro do polígono? (regra par/ímpar) */
export function pointInPolygon(p: Point, polygon: Point[]): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!
    const b = polygon[j]!
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** Casas cujo centro fica dentro do polígono, em faixas `[y, x0, x1, …]`. */
export function polygonSpans(polygon: Point[]): number[] {
  if (polygon.length < 3) return []
  const xs = polygon.map((p) => p.x)
  const ys = polygon.map((p) => p.y)
  const [x0, x1] = [Math.floor(Math.min(...xs)), Math.ceil(Math.max(...xs))]
  const [y0, y1] = [Math.floor(Math.min(...ys)), Math.ceil(Math.max(...ys))]
  const spans: number[] = []
  for (let y = y0; y < y1; y++) {
    let start: number | null = null
    for (let x = x0; x <= x1; x++) {
      const inside = x < x1 && pointInPolygon({ x: x + 0.5, y: y + 0.5 }, polygon)
      if (inside && start === null) start = x
      if (!inside && start !== null) {
        spans.push(y, start, x - 1)
        start = null
      }
    }
  }
  return spans
}

// ── Penumbra: faixas de casas já vistas ──────────────────────

type Rows = Map<number, [number, number][]>

function toRows(flat: number[], rows: Rows = new Map()): Rows {
  for (let i = 0; i + 2 < flat.length; i += 3) {
    const [y, a, b] = [flat[i]!, flat[i + 1]!, flat[i + 2]!]
    const list = rows.get(y) ?? []
    list.push(a <= b ? [a, b] : [b, a])
    rows.set(y, list)
  }
  return rows
}

function toFlat(rows: Rows): number[] {
  const flat: number[] = []
  for (const y of [...rows.keys()].sort((p, q) => p - q)) {
    const spans = rows.get(y)!.sort((p, q) => p[0] - q[0])
    let [x0, x1] = spans[0]!
    for (const [a, b] of spans.slice(1)) {
      if (a <= x1 + 1) {
        x1 = Math.max(x1, b)
      } else {
        flat.push(y, x0, x1)
        ;[x0, x1] = [a, b]
      }
    }
    flat.push(y, x0, x1)
  }
  return flat
}

/** Junta faixas (como o servidor faz). */
export function mergeExplored(current: number[], added: number[]): number[] {
  return toFlat(toRows(added, toRows(current)))
}

/** Faixas de `added` que ainda não estão em `current` (o que mandar ao servidor). */
export function newSpans(current: number[], added: number[]): number[] {
  const rows = toRows(current)
  const out: number[] = []
  for (let i = 0; i + 2 < added.length; i += 3) {
    const [y, a, b] = [added[i]!, added[i + 1]!, added[i + 2]!]
    const known = (rows.get(y) ?? []).sort((p, q) => p[0] - q[0])
    let x = a
    for (const [k0, k1] of known) {
      if (k1 < x || k0 > b) continue
      if (k0 > x) out.push(y, x, k0 - 1)
      x = Math.max(x, k1 + 1)
    }
    if (x <= b) out.push(y, x, b)
  }
  return toFlat(toRows(out))
}

/** A peça (pelo centro) está à vista agora? Revelada pelo Mestre ou dentro da visão de uma peça sua. */
export function pointVisible(p: Point, areas: Point[][], fogged: boolean): boolean {
  return !fogged || areas.some((area) => pointInPolygon(p, area))
}
