/**
 * Regras do tabuleiro (puras, sem banco): grade em casas, uma peça por casa.
 * Coordenadas começam em 0 no canto superior esquerdo.
 */
export interface Cell {
  x: number
  y: number
}

export interface PlacedToken extends Cell {
  id: number
}

/** Limites da grade (em casas), para caber em qualquer tela com rolagem. */
export const GRID_LIMITS = { min: 5, max: 60 } as const

export function isInsideGrid(cell: Cell, cols: number, rows: number): boolean {
  return Number.isInteger(cell.x) && Number.isInteger(cell.y) && cell.x >= 0 && cell.y >= 0 && cell.x < cols && cell.y < rows
}

/** A casa já tem outra peça? (`ignoreId` = a própria peça que está se movendo) */
export function isOccupied(cell: Cell, tokens: PlacedToken[], ignoreId?: number): boolean {
  return tokens.some((t) => t.id !== ignoreId && t.x === cell.x && t.y === cell.y)
}

/** Primeira casa livre, lendo linha por linha. `null` se a grade estiver cheia. */
export function firstFreeCell(tokens: Cell[], cols: number, rows: number): Cell | null {
  const taken = new Set(tokens.map((t) => `${t.x},${t.y}`))
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!taken.has(`${x},${y}`)) return { x, y }
    }
  }
  return null
}

/**
 * Ao diminuir a grade, as peças que ficaram de fora voltam para a primeira casa
 * livre. Devolve só as peças que precisam mudar de lugar. Se não houver casa
 * livre, a peça vai para o canto (0, 0) — nunca fica fora da grade.
 */
export function relocateOutside(tokens: PlacedToken[], cols: number, rows: number): PlacedToken[] {
  const inside = tokens.filter((t) => isInsideGrid(t, cols, rows))
  const moves: PlacedToken[] = []
  for (const token of tokens) {
    if (isInsideGrid(token, cols, rows)) continue
    const cell = firstFreeCell(inside, cols, rows) ?? { x: 0, y: 0 }
    const moved = { id: token.id, ...cell }
    inside.push(moved)
    moves.push(moved)
  }
  return moves
}
