import { describe, expect, it } from 'vitest'
import {
  addBrushPoint,
  FOG_LIMITS,
  fogBounds,
  fogRectFromDrag,
  isFogged,
  isPointFogged,
  normalizeFogBrush,
  normalizeFogRect,
  pushFogShape,
  TOKEN_VISION,
  typedVision,
  VISION_CHOICES,
  visionLabel,
  visionRadius,
} from '@/domain/fog'

const reveal = (x: number, y: number, w: number, h: number) => ({ x, y, w, h, reveal: true })
const hide = (x: number, y: number, w: number, h: number) => ({ x, y, w, h, reveal: false })
const brush = (points: number[], r = 1, show = true) => ({ shape: 'brush' as const, points, r, reveal: show })

describe('névoa (frontend, igual ao servidor)', () => {
  it('arrastar para cima/esquerda vira um retângulo de casas inteiras', () => {
    expect(fogRectFromDrag({ x: 5.5, y: 4.2 }, { x: 2.3, y: 2.2 }, true)).toEqual(reveal(2, 2, 4, 3))
  })

  it('um toque vale uma casa', () => {
    expect(normalizeFogRect(reveal(3.4, 3.6, 0, 0))).toEqual(reveal(3, 3, 1, 1))
  })

  it('o novo tira os que ficam por baixo; cobrir onde nada foi revelado não guarda nada', () => {
    expect(pushFogShape([reveal(1, 1, 1, 1)], reveal(0, 0, 5, 5))).toEqual([reveal(0, 0, 5, 5)])
    expect(pushFogShape([], hide(0, 0, 3, 3))).toEqual([])
  })

  it('isFogged: o último retângulo que passa pela casa decide', () => {
    const rects = [reveal(0, 0, 4, 4), hide(1, 1, 1, 1)]
    expect(isFogged({ x: 0, y: 0 }, rects)).toBe(false)
    expect(isFogged({ x: 1, y: 1 }, rects)).toBe(true)
    expect(isFogged({ x: 9, y: 9 }, rects)).toBe(true)
  })
})

describe('pincel da névoa', () => {
  it('normaliza como o servidor: raio nos limites, pontos arredondados, sem repetidos', () => {
    expect(normalizeFogBrush({ points: [1.234, 2, 1.234, 2, 4, 5], r: 99, reveal: true })).toEqual(brush([1.23, 2, 4, 5], FOG_LIMITS.brushRadius.max))
    expect(normalizeFogBrush({ points: [], r: 1, reveal: true })).toBeNull()
  })

  it('a pincelada só guarda pontos afastados (traço liso com poucos pontos)', () => {
    let pts = addBrushPoint([], { x: 0, y: 0 }, 1)
    expect(pts).toEqual([0, 0])
    expect(addBrushPoint(pts, { x: 0.1, y: 0 }, 1)).toBe(pts)
    pts = addBrushPoint(pts, { x: 1, y: 0 }, 1)
    expect(pts).toEqual([0, 0, 1, 0])
  })

  it('o pincel revela um traço de pontas redondas; um retângulo por cima o substitui', () => {
    const shapes = pushFogShape([], brush([0, 0, 4, 0], 1))
    expect(isPointFogged({ x: 2, y: 0.9 }, shapes)).toBe(false)
    expect(isPointFogged({ x: -0.9, y: 0 }, shapes)).toBe(false)
    expect(isPointFogged({ x: 2, y: 1.2 }, shapes)).toBe(true)
    expect(isFogged({ x: 1, y: 0 }, [brush([1.5, 0.5], 0.5)])).toBe(false)
    expect(fogBounds(brush([0, 0, 4, 0], 1))).toEqual({ x: -1, y: -1, w: 6, h: 2 })
    expect(pushFogShape(shapes, reveal(-2, -2, 10, 10))).toEqual([reveal(-2, -2, 10, 10)])
  })
})

describe('visão das peças', () => {
  it('raio a partir do centro: metade da peça + a visão; sem visão, só a peça', () => {
    expect(visionRadius({ size: 1, vision: 6 })).toBe(6.5)
    expect(visionRadius({ size: 2, vision: null })).toBe(1.5)
  })

  it('texto com casas e metros', () => {
    expect(visionLabel(6, 1.5)).toBe('6 casas (9 m)')
    expect(visionLabel(1, 1.5)).toBe('1 casa (1,5 m)')
    expect(visionLabel(null, 1.5)).toBe('Só a peça')
  })

  it('visão: escolhas prontas e o campo "Outro" (vazio ou 0 = só a peça)', () => {
    // Escolhas prontas: só a peça e os raios mais usados, dentro do limite
    expect(VISION_CHOICES[0]).toBeNull()
    expect(VISION_CHOICES.every((v) => v === null || (v >= TOKEN_VISION.min && v <= TOKEN_VISION.max))).toBe(true)
    // Campo "Outro": vazio ou 0 = só a peça; fora do limite ou quebrado = não muda
    expect(typedVision('')).toBeNull()
    expect(typedVision('0')).toBeNull()
    expect(typedVision(' 15 ')).toBe(15)
    expect(typedVision(60)).toBe(60)
    expect(typedVision(61)).toBeUndefined()
    expect(typedVision('2.5')).toBeUndefined()
    expect(typedVision('-3')).toBeUndefined()
  })
})
