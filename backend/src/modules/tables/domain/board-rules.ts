/**
 * Regras do tabuleiro (puras, sem banco). A grade é infinita: as casas podem
 * ter coordenadas negativas. Só existe um limite de segurança bem largo.
 * Uma peça por casa.
 */
export interface Cell {
  x: number
  y: number
}

export interface PlacedToken extends Cell {
  id: number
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

/** A casa já tem outra peça? (`ignoreId` = a própria peça que está se movendo) */
export function isOccupied(cell: Cell, tokens: PlacedToken[], ignoreId?: number): boolean {
  return tokens.some((t) => t.id !== ignoreId && t.x === cell.x && t.y === cell.y)
}

/**
 * Casa livre mais perto do ponto pedido (o próprio ponto, se estiver livre),
 * procurando em anéis cada vez maiores. Dentro do mesmo anel, a ordem é:
 * linha de cima para baixo, coluna da esquerda para a direita.
 */
export function nearestFreeCell(target: Cell, tokens: Cell[]): Cell {
  const taken = new Set(tokens.map((t) => `${t.x},${t.y}`))
  for (let r = 0; r <= SEARCH_RADIUS; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue // só a borda do anel
        const cell = { x: target.x + dx, y: target.y + dy }
        if (!taken.has(`${cell.x},${cell.y}`) && isValidCell(cell)) return cell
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
