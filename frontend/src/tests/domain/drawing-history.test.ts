import { describe, expect, it } from 'vitest'
import { isTypingTarget, isUndoShortcut, pushUndo, replaceUndoId, type DrawingUndo } from '@/domain/drawing-history'

const key = (k: string, mods: Partial<Record<'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey', boolean>> = {}) => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  ...mods,
})

describe('desfazer desenhos (Ctrl+Z)', () => {
  it('a pilha guarda os últimos passos, até o limite', () => {
    let stack: DrawingUndo[] = []
    for (let id = 1; id <= 4; id++) stack = pushUndo(stack, { kind: 'draw', id }, 3)
    expect(stack).toEqual([
      { kind: 'draw', id: 2 },
      { kind: 'draw', id: 3 },
      { kind: 'draw', id: 4 },
    ])
  })

  it('o id provisório do desenho vira o definitivo', () => {
    const stack: DrawingUndo[] = [{ kind: 'draw', id: -1 }, { kind: 'clear' }, { kind: 'erase', id: 7 }]
    expect(replaceUndoId(stack, -1, 42)).toEqual([{ kind: 'draw', id: 42 }, { kind: 'clear' }, { kind: 'erase', id: 7 }])
  })

  it('Ctrl+Z e Cmd+Z desfazem; com Shift ou Alt, não', () => {
    expect(isUndoShortcut(key('z', { ctrlKey: true }))).toBe(true)
    expect(isUndoShortcut(key('Z', { ctrlKey: true }))).toBe(true)
    expect(isUndoShortcut(key('z', { metaKey: true }))).toBe(true)
    expect(isUndoShortcut(key('z'))).toBe(false)
    expect(isUndoShortcut(key('z', { ctrlKey: true, shiftKey: true }))).toBe(false)
    expect(isUndoShortcut(key('z', { ctrlKey: true, altKey: true }))).toBe(false)
    expect(isUndoShortcut(key('y', { ctrlKey: true }))).toBe(false)
  })

  it('num campo de texto, o Ctrl+Z é do campo', () => {
    expect(isTypingTarget(document.createElement('input'))).toBe(true)
    expect(isTypingTarget(document.createElement('textarea'))).toBe(true)
    expect(isTypingTarget(document.createElement('button'))).toBe(false)
    expect(isTypingTarget(null)).toBe(false)
  })
})
