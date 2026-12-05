import { describe, expect, it } from 'vitest'
import { fogRectFromDrag, isFogged, normalizeFogRect, pushFogRect } from '@/domain/fog'

const reveal = (x: number, y: number, w: number, h: number) => ({ x, y, w, h, reveal: true })
const hide = (x: number, y: number, w: number, h: number) => ({ x, y, w, h, reveal: false })

describe('névoa (frontend, igual ao servidor)', () => {
  it('arrastar para cima/esquerda vira um retângulo de casas inteiras', () => {
    expect(fogRectFromDrag({ x: 5.5, y: 4.2 }, { x: 2.3, y: 2.2 }, true)).toEqual(reveal(2, 2, 4, 3))
  })

  it('um toque vale uma casa', () => {
    expect(normalizeFogRect(reveal(3.4, 3.6, 0, 0))).toEqual(reveal(3, 3, 1, 1))
  })

  it('o novo tira os que ficam por baixo; cobrir onde nada foi revelado não guarda nada', () => {
    expect(pushFogRect([reveal(1, 1, 1, 1)], reveal(0, 0, 5, 5))).toEqual([reveal(0, 0, 5, 5)])
    expect(pushFogRect([], hide(0, 0, 3, 3))).toEqual([])
  })

  it('isFogged: o último retângulo que passa pela casa decide', () => {
    const rects = [reveal(0, 0, 4, 4), hide(1, 1, 1, 1)]
    expect(isFogged({ x: 0, y: 0 }, rects)).toBe(false)
    expect(isFogged({ x: 1, y: 1 }, rects)).toBe(true)
    expect(isFogged({ x: 9, y: 9 }, rects)).toBe(true)
  })
})
