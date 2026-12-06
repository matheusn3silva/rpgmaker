import { overlaps, type PlacedToken } from './board-rules'

/**
 * Mover várias peças de uma vez (seleção com Ctrl/Shift ou retângulo, como no
 * Windows). Regras puras: confere a posição FINAL de todas juntas, então uma peça
 * pode ir para a casa que outra do grupo está deixando.
 */
export const GROUP_MOVE_LIMIT = 50

export interface TokenMove {
  id: number
  x: number
  y: number
}

/** Mensagem do problema (para o jogador) ou `null` se o movimento pode acontecer. */
export function groupMoveConflict(moves: TokenMove[], sceneTokens: PlacedToken[]): string | null {
  const ids = new Set(moves.map((m) => m.id))
  if (ids.size !== moves.length) return 'A mesma peça apareceu duas vezes'
  const byId = new Map(sceneTokens.map((t) => [t.id, t]))
  const finals: PlacedToken[] = []
  for (const m of moves) {
    const token = byId.get(m.id)
    if (!token) return 'As peças precisam estar na mesma cena'
    finals.push({ id: m.id, x: m.x, y: m.y, size: token.size })
  }
  const staying = sceneTokens.filter((t) => !ids.has(t.id))
  for (const [i, area] of finals.entries()) {
    if (staying.some((t) => overlaps(area, t))) return 'Essa casa já está ocupada'
    if (finals.some((other, j) => j !== i && overlaps(area, other))) return 'As peças ficariam uma em cima da outra'
  }
  return null
}
