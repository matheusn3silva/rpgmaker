import { describe, expect, it } from 'vitest'
import { groupMoveBlocked, groupMoves, tokensInRect, toggleInSelection } from '@/domain/selection'

const tokens = [
  { id: 1, x: 0, y: 0, size: 1 },
  { id: 2, x: 1, y: 0, size: 1 },
  { id: 3, x: 5, y: 5, size: 2 },
]

describe('seleção de várias peças', () => {
  it('Ctrl+clique põe e tira da seleção', () => {
    expect(toggleInSelection([1], 2)).toEqual([1, 2])
    expect(toggleInSelection([1, 2], 1)).toEqual([2])
  })

  it('retângulo pega as peças com o centro dentro (em qualquer direção de arraste)', () => {
    expect(tokensInRect(tokens, { x: -0.5, y: -0.5 }, { x: 2, y: 1 })).toEqual([1, 2])
    expect(tokensInRect(tokens, { x: 7, y: 7 }, { x: 4.5, y: 4.5 })).toEqual([3])
    expect(tokensInRect(tokens, { x: 10, y: 10 }, { x: 12, y: 12 })).toEqual([])
  })

  it('todas andam o mesmo tanto', () => {
    expect(groupMoves(tokens, [1, 2], { x: 1, y: 2 })).toEqual([
      { id: 1, x: 1, y: 2 },
      { id: 2, x: 2, y: 2 },
    ])
  })

  it('a fila anda junto; bater numa peça parada (ou grande) bloqueia', () => {
    expect(groupMoveBlocked(groupMoves(tokens, [1, 2], { x: 1, y: 0 }), tokens)).toBe(false)
    expect(groupMoveBlocked(groupMoves(tokens, [1, 2], { x: 5, y: 6 }), tokens)).toBe(true)
  })
})
