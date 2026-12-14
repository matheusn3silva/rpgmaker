import { describe, expect, it } from 'vitest'
import {
  copyPasteShortcut,
  DOUBLE_TAP_MS,
  groupMoveBlocked,
  groupMoves,
  isDoubleTap,
  tokensInRect,
  tokensToPaste,
  toggleInSelection,
} from '@/domain/selection'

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

describe('toque duplo (abre a Ficha da peça)', () => {
  it('a mesma peça, a tempo, é um toque duplo', () => {
    expect(isDoubleTap({ id: 1, at: 1000 }, { id: 1, at: 1000 + DOUBLE_TAP_MS })).toBe(true)
    expect(isDoubleTap({ id: 1, at: 1000 }, { id: 1, at: 1200 })).toBe(true)
  })

  it('outra peça, tempo demais ou nenhum toque antes não é', () => {
    expect(isDoubleTap(null, { id: 1, at: 1000 })).toBe(false)
    expect(isDoubleTap({ id: 2, at: 1000 }, { id: 1, at: 1100 })).toBe(false)
    expect(isDoubleTap({ id: 1, at: 1000 }, { id: 1, at: 1001 + DOUBLE_TAP_MS })).toBe(false)
    expect(isDoubleTap({ id: 1, at: 2000 }, { id: 1, at: 1000 })).toBe(false)
  })
})

describe('Ctrl+C e Ctrl+V das peças', () => {
  const key = (k: string, extra: Partial<KeyboardEvent> = {}) => ({ key: k, ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, ...extra })

  it('Ctrl (ou Cmd) + C copia e + V cola, em maiúscula ou minúscula', () => {
    expect(copyPasteShortcut(key('c'))).toBe('copy')
    expect(copyPasteShortcut(key('V'))).toBe('paste')
    expect(copyPasteShortcut(key('c', { ctrlKey: false, metaKey: true }))).toBe('copy')
  })

  it('sem Ctrl, com Shift ou Alt, ou outra tecla: nada', () => {
    expect(copyPasteShortcut(key('c', { ctrlKey: false }))).toBeNull()
    expect(copyPasteShortcut(key('v', { shiftKey: true }))).toBeNull()
    expect(copyPasteShortcut(key('c', { altKey: true }))).toBeNull()
    expect(copyPasteShortcut(key('x'))).toBeNull()
  })

  it('cola só as copiadas que ainda estão na mesa e que você controla, na ordem', () => {
    const mine = (t: { id: number }) => t.id !== 2
    expect(tokensToPaste([3, 1, 2, 9], tokens, mine).map((t) => t.id)).toEqual([3, 1])
    expect(tokensToPaste([], tokens, mine)).toEqual([])
  })
})
