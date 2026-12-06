import { describe, expect, it } from 'vitest'
import { cellCenter, formatDistance, METERS_PER_CELL, rulerCells, sameRuler } from '@/domain/ruler'

describe('régua', () => {
  it('encaixa no centro da casa (inclusive nas negativas)', () => {
    expect(cellCenter({ x: 2.9, y: 0.1 })).toEqual({ x: 2.5, y: 0.5 })
    expect(cellCenter({ x: -0.2, y: -1.7 })).toEqual({ x: -0.5, y: -1.5 })
  })

  it('mede em casas; a diagonal conta como 1 casa', () => {
    expect(rulerCells({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 })).toBe(0)
    expect(rulerCells({ x: 0.5, y: 0.5 }, { x: 4.5, y: 0.5 })).toBe(4)
    expect(rulerCells({ x: 0.5, y: 0.5 }, { x: 3.5, y: 3.5 })).toBe(3)
    expect(rulerCells({ x: 0.5, y: 0.5 }, { x: -2.5, y: 5.5 })).toBe(5)
  })

  it('mostra casas e metros', () => {
    expect(METERS_PER_CELL).toBe(1.5)
    expect(formatDistance(1)).toBe('1 casa · 1,5 m')
    expect(formatDistance(4)).toBe('4 casas · 6 m')
    expect(formatDistance(0)).toBe('0 casas · 0 m')
  })

  it('sameRuler compara os pontos (null só é igual a null)', () => {
    const a = { from: { x: 0.5, y: 0.5 }, to: { x: 1.5, y: 0.5 } }
    expect(sameRuler(a, { from: { ...a.from }, to: { ...a.to } })).toBe(true)
    expect(sameRuler(a, { ...a, to: { x: 2.5, y: 0.5 } })).toBe(false)
    expect(sameRuler(null, null)).toBe(true)
    expect(sameRuler(a, null)).toBe(false)
  })
})
