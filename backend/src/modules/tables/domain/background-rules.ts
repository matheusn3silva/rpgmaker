import { BOARD_LIMIT } from './board-rules'

/**
 * Imagem de fundo (mapa) do tabuleiro.
 * Posição = canto superior esquerdo, em casas (pode ser fracionada e negativa).
 * Largura em casas; a altura segue a proporção da imagem (o navegador calcula).
 */
export const BACKGROUND_LIMITS = {
  minWidth: 1,
  maxWidth: 500,
  position: BOARD_LIMIT,
} as const

export const DEFAULT_BACKGROUND = { x: 0, y: 0, width: 20 } as const

export interface BackgroundPlacement {
  x: number
  y: number
  width: number
}

/** Centésimos de casa bastam (evita números como 3.0000000004 no banco). */
function round2(value: number): number {
  return Math.round(value * 100) / 100 + 0 // + 0 troca o -0 por 0
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Junta a mudança com a posição atual, arredonda e mantém dentro dos limites. */
export function normalizePlacement(current: BackgroundPlacement, change: Partial<BackgroundPlacement>): BackgroundPlacement {
  const { minWidth, maxWidth, position } = BACKGROUND_LIMITS
  return {
    x: round2(clamp(change.x ?? current.x, -position, position)),
    y: round2(clamp(change.y ?? current.y, -position, position)),
    width: round2(clamp(change.width ?? current.width, minWidth, maxWidth)),
  }
}
