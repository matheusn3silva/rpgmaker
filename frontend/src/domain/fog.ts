import type { Point } from '@/domain/board'
import type { FogRect } from '@/types/table.types'

/**
 * Névoa de guerra (espelho de \`tables/domain/scene-rules.ts\` no backend).
 * Cobre a cena inteira; o Mestre revela ou cobre de novo retângulos de casas, em ordem.
 */
export const FOG_LIMITS = { rects: 300, side: 1000, board: 10_000 } as const

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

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

/** Retângulo arrastado na tela (pontos do tabuleiro, em casas) → retângulo de casas inteiras. */
export function fogRectFromDrag(a: Point, b: Point, reveal: boolean): FogRect {
  return normalizeFogRect({ x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y, reveal })
}

function covers(outer: FogRect, inner: FogRect): boolean {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
}

/** Junta um retângulo à névoa, como o servidor faz (para mostrar na hora, antes da resposta). */
export function pushFogRect(rects: FogRect[], rect: FogRect): FogRect[] {
  const next = normalizeFogRect(rect)
  const kept = rects.filter((r) => !covers(next, r))
  if (!next.reveal && !kept.some((r) => r.reveal)) return kept
  return [...kept, next]
}

/** A casa está coberta pela névoa? (o último retângulo que passa por ela decide) */
export function isFogged(cell: Point, rects: FogRect[]): boolean {
  let fogged = true
  for (const r of rects) {
    if (cell.x >= r.x && cell.x < r.x + r.w && cell.y >= r.y && cell.y < r.y + r.h) fogged = !r.reveal
  }
  return fogged
}
