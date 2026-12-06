import { BOARD_LIMIT } from './board-rules'

/**
 * Obstáculos da névoa: paredes (segmentos de reta) que bloqueiam a visão das peças.
 * As pontas encaixam de meia em meia casa. Só o Mestre desenha e apaga.
 * Os jogadores recebem as paredes para calcular, no navegador, o que cada peça enxerga.
 */
export const WALL_LIMITS = {
  perScene: 1000,
  perRequest: 50,
  /** Comprimento máximo de uma parede, em casas. */
  length: 200,
} as const

export interface WallInput {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface Wall extends WallInput {
  id: string
}

/** Encaixa na meia casa mais próxima, dentro do tabuleiro. */
export function snapHalf(n: number): number {
  return Math.min(Math.max(Math.round(n * 2) / 2, -BOARD_LIMIT), BOARD_LIMIT)
}

/** Parede com as pontas encaixadas. `null` = sem comprimento ou comprida demais. */
export function normalizeWall(input: WallInput): WallInput | null {
  if (![input.x1, input.y1, input.x2, input.y2].every((n) => typeof n === 'number' && Number.isFinite(n))) return null
  const wall = { x1: snapHalf(input.x1), y1: snapHalf(input.y1), x2: snapHalf(input.x2), y2: snapHalf(input.y2) }
  const length = Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1)
  if (length === 0 || length > WALL_LIMITS.length) return null
  return wall
}

const sameWall = (a: WallInput, b: WallInput) =>
  (a.x1 === b.x1 && a.y1 === b.y1 && a.x2 === b.x2 && a.y2 === b.y2) || (a.x1 === b.x2 && a.y1 === b.y2 && a.x2 === b.x1 && a.y2 === b.y1)

/**
 * Junta paredes novas (as inválidas e as repetidas ficam de fora).
 * `null` = passaria do limite da cena.
 */
export function addWalls(walls: Wall[], inputs: WallInput[], makeId: () => string): Wall[] | null {
  const next = [...walls]
  for (const input of inputs) {
    const wall = normalizeWall(input)
    if (!wall || next.some((w) => sameWall(w, wall))) continue
    next.push({ id: makeId(), ...wall })
  }
  return next.length > WALL_LIMITS.perScene ? null : next
}

/** Tira uma parede. `null` = não existe. */
export function removeWall(walls: Wall[], id: string): Wall[] | null {
  const next = walls.filter((w) => w.id !== id)
  return next.length === walls.length ? null : next
}

/** Lê as paredes salvas (JSON), descartando o que não for válido. */
export function readWalls(value: unknown): Wall[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const w = item as Partial<Wall> | null
    if (!w || typeof w.id !== 'string' || !w.id) return []
    const wall = normalizeWall(w as WallInput)
    return wall ? [{ id: w.id, ...wall }] : []
  })
}
