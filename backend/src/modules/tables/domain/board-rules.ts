/**
 * Regras do tabuleiro (puras, sem banco). A grade é infinita: as casas podem
 * ter coordenadas negativas. Só existe um limite de segurança bem largo.
 * Uma peça por casa. Uma peça de tamanho N ocupa N×N casas a partir de (x, y)
 * (o canto de cima à esquerda); duas peças não podem se sobrepor.
 */
export interface Cell {
  x: number
  y: number
}

export interface PlacedToken extends Cell {
  id: number
  /** Lado em casas (1 = uma casa). */
  size?: number
}

/** Área de uma peça: canto (x, y) e lado em casas. */
export interface Area extends Cell {
  size?: number
}

/** Tamanho da peça: lado de 1 a 5 casas. A peça nova entra com `initial` (2×2: dá para ver a foto sem aproximar). */
export const TOKEN_SIZE = { min: 1, max: 5, initial: 2 } as const

export function clampTokenSize(size: number | null | undefined): number {
  const n = typeof size === 'number' && Number.isFinite(size) ? Math.round(size) : 1
  return Math.min(Math.max(n, TOKEN_SIZE.min), TOKEN_SIZE.max)
}

/** Raio de visão da peça na névoa, em casas a partir da borda (1 a 60; `null` = sem visão própria). */
export const TOKEN_VISION = { min: 1, max: 60 } as const

export function clampVision(vision: number | null | undefined): number | null {
  if (typeof vision !== 'number' || !Number.isFinite(vision) || vision < TOKEN_VISION.min) return null
  return Math.min(Math.round(vision), TOKEN_VISION.max)
}

/** As duas áreas dividem alguma casa? */
export function overlaps(a: Area, b: Area): boolean {
  const sa = clampTokenSize(a.size)
  const sb = clampTokenSize(b.size)
  return a.x < b.x + sb && b.x < a.x + sa && a.y < b.y + sb && b.y < a.y + sa
}

/** Limite de segurança das coordenadas (em casas, para cada lado). */
export const BOARD_LIMIT = 10_000

/** Raio máximo (em casas) da busca por uma casa livre perto do ponto pedido. */
const SEARCH_RADIUS = 60

export function isValidCell(cell: Cell): boolean {
  return (
    Number.isInteger(cell.x) &&
    Number.isInteger(cell.y) &&
    Math.abs(cell.x) <= BOARD_LIMIT &&
    Math.abs(cell.y) <= BOARD_LIMIT
  )
}

/** A área (casa ou peça grande) já tem outra peça? (`ignoreId` = a própria peça que está se movendo) */
export function isOccupied(area: Area, tokens: PlacedToken[], ignoreId?: number): boolean {
  return tokens.some((t) => t.id !== ignoreId && overlaps(area, t))
}

/**
 * Casa livre mais perto do ponto pedido (o próprio ponto, se estiver livre) para uma
 * peça de lado `size`, procurando em anéis cada vez maiores. Dentro do mesmo anel, a
 * ordem é: linha de cima para baixo, coluna da esquerda para a direita.
 */
export function nearestFreeCell(target: Cell, tokens: Area[], size = 1): Cell {
  for (let r = 0; r <= SEARCH_RADIUS; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue // só a borda do anel
        const cell = { x: target.x + dx, y: target.y + dy }
        if (isValidCell(cell) && !tokens.some((t) => overlaps({ ...cell, size }, t))) return cell
      }
    }
  }
  return target
}

/** Vida/Centelha atual: entre 0 e o máximo (inteiro). */
export function clampResource(value: number, max: number): number {
  return Math.min(Math.max(Math.round(value), 0), Math.max(max, 0))
}

/** Valor atual guardado na peça; `null` (nunca mexido) = cheio. */
export function currentResource(stored: number | null, max: number): number {
  return stored === null ? Math.max(max, 0) : clampResource(stored, max)
}
