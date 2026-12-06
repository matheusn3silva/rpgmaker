/**
 * Desenhos no tabuleiro (puros, sem banco). Os pontos ficam em casas
 * (fracionárias) — assim o desenho acompanha o zoom e a posição das peças.
 */
export const DRAWING_SHAPES = ['free', 'line', 'rect', 'circle'] as const
export type DrawingShape = (typeof DRAWING_SHAPES)[number]

export const DRAWING_LIMITS = {
  /** Pontos de um traço livre (cada ponto = x e y). */
  maxPoints: 2000,
  /** Espessura do traço, em casas. */
  minWidth: 0.02,
  maxWidth: 1,
  /** Desenhos por mesa (o Mestre pode limpar). */
  maxPerTable: 1000,
} as const

export const COLOR_PATTERN = /^#[0-9a-f]{6}$/i

/** Limite de coordenada dos pontos (o mesmo das peças, com folga). */
const COORD_LIMIT = 10_001

export interface DrawingInput {
  shape: DrawingShape
  points: number[]
}

/** Problema com os pontos do desenho (mensagem para o usuário) ou `null` se estiver tudo certo. */
export function drawingPointsError({ shape, points }: DrawingInput): string | null {
  if (points.length % 2 !== 0) return 'Desenho inválido'
  if (points.some((n) => !Number.isFinite(n) || Math.abs(n) > COORD_LIMIT)) return 'Desenho fora do tabuleiro'
  const count = points.length / 2
  if (shape === 'free') {
    if (count < 2) return 'Desenho muito curto'
    if (count > DRAWING_LIMITS.maxPoints) return 'Desenho muito longo: faça em partes'
  } else if (count !== 2) {
    return 'Formas (linha, retângulo, círculo) têm exatamente 2 pontos'
  }
  return null
}

/** Arredonda para 2 casas decimais (um centésimo de casa basta e economiza espaço). */
export function normalizePoints(points: number[]): number[] {
  return points.map((n) => Math.round(n * 100) / 100)
}

/**
 * Lixeira: um desenho apagado (ou limpo pelo Mestre) fica guardado por este tempo,
 * para o Ctrl+Z devolver igualzinho (mesmo autor, mesmos pontos). Depois some de vez.
 */
export const DRAWING_TRASH_MS = 60 * 60 * 1000

/** Desenhos na lixeira desde antes disto já podem ser apagados de vez. */
export function trashCutoff(now: Date): Date {
  return new Date(now.getTime() - DRAWING_TRASH_MS)
}
