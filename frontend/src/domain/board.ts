/**
 * Regras de interface do tabuleiro (puras, sem Vue). As mesmas regras são
 * validadas no servidor (`backend/src/modules/tables/domain/board-rules.ts`);
 * aqui elas servem para responder na hora, antes da resposta da API.
 */
export interface Cell {
  x: number
  y: number
}

/** Limites da grade (iguais aos do backend). */
export const GRID_LIMITS = { min: 5, max: 60 } as const

/** Zoom: tamanho de cada casa em pixels. */
export const CELL_SIZES = [32, 40, 48, 56, 64, 80] as const
export const DEFAULT_CELL_SIZE = 48
export const MIN_CELL_SIZE = CELL_SIZES[0]
export const MAX_CELL_SIZE = CELL_SIZES[CELL_SIZES.length - 1]!

/** Casa correspondente a um ponto (em px) dentro da grade, sempre dentro dos limites. */
export function cellAt(px: number, py: number, cellSize: number, cols: number, rows: number): Cell {
  const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max - 1)
  return { x: clamp(Math.floor(px / cellSize), cols), y: clamp(Math.floor(py / cellSize), rows) }
}

export function isOccupied(cell: Cell, tokens: (Cell & { id: number })[], ignoreId?: number): boolean {
  return tokens.some((t) => t.id !== ignoreId && t.x === cell.x && t.y === cell.y)
}

/** Passo de uma seta do teclado (ou `null` se a tecla não move). */
export function arrowStep(key: string): Cell | null {
  const steps: Record<string, Cell> = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
  }
  return steps[key] ?? null
}

/** Próximo nível de zoom (+1 aproxima, -1 afasta), sem passar dos limites. */
export function nextCellSize(current: number, direction: 1 | -1): number {
  const index = CELL_SIZES.findIndex((size) => size >= current)
  const base = index < 0 ? CELL_SIZES.length - 1 : index
  const target = Math.min(Math.max(base + direction, 0), CELL_SIZES.length - 1)
  return CELL_SIZES[target]!
}

/** Mantém o tamanho da grade dentro dos limites (campos do formulário). */
export function clampGridSize(value: number): number {
  if (!Number.isFinite(value)) return GRID_LIMITS.min
  return Math.min(Math.max(Math.round(value), GRID_LIMITS.min), GRID_LIMITS.max)
}

/** Aplica um movimento numa lista de peças (imutável: devolve uma lista nova). */
export function withTokenAt<T extends Cell & { id: number }>(tokens: T[], id: number, cell: Cell): T[] {
  return tokens.map((t) => (t.id === id ? { ...t, x: cell.x, y: cell.y } : t))
}
