import { describe, expect, it } from 'vitest'
import {
  canEraseDrawing,
  circleRadius,
  distanceToSegment,
  drawingAt,
  flatten,
  hitsDrawing,
  simplifyPath,
  toPoints,
} from '@/domain/drawing'
import type { DrawingShape } from '@/types/table.types'

const drawing = (shape: DrawingShape, points: number[], width = 0.1) => ({ shape, points, width })

describe('simplifyPath', () => {
  it('tira pontos colados, mas mantém o começo e o fim', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 0.01, y: 0 },
      { x: 0.5, y: 0 },
      { x: 0.51, y: 0 },
    ]
    expect(simplifyPath(path, 0.1)).toEqual([path[0], path[2], path[3]])
  })
})

describe('flatten / toPoints', () => {
  it('ida e volta', () => {
    const pts = [
      { x: 1, y: 2 },
      { x: -3, y: 4 },
    ]
    expect(flatten(pts)).toEqual([1, 2, -3, 4])
    expect(toPoints([1, 2, -3, 4])).toEqual(pts)
  })
})

describe('geometria', () => {
  it('distância até um segmento', () => {
    expect(distanceToSegment({ x: 1, y: 1 }, { x: 0, y: 0 }, { x: 2, y: 0 })).toBe(1)
    expect(distanceToSegment({ x: 5, y: 0 }, { x: 0, y: 0 }, { x: 2, y: 0 })).toBe(3)
  })

  it('raio do círculo', () => {
    expect(circleRadius([1, 1, 4, 5])).toBe(5)
  })
})

describe('hitsDrawing', () => {
  it('linha: só perto do traço', () => {
    const line = drawing('line', [0, 0, 4, 0])
    expect(hitsDrawing(line, { x: 2, y: 0.1 }, 0.1)).toBe(true)
    expect(hitsDrawing(line, { x: 2, y: 1 }, 0.1)).toBe(false)
  })

  it('retângulo e círculo: dentro conta', () => {
    expect(hitsDrawing(drawing('rect', [0, 0, 3, 2]), { x: 1.5, y: 1 }, 0.1)).toBe(true)
    expect(hitsDrawing(drawing('rect', [0, 0, 3, 2]), { x: 5, y: 1 }, 0.1)).toBe(false)
    expect(hitsDrawing(drawing('circle', [0, 0, 2, 0]), { x: 1, y: 1 }, 0.1)).toBe(true)
    expect(hitsDrawing(drawing('circle', [0, 0, 2, 0]), { x: 3, y: 0 }, 0.1)).toBe(false)
  })

  it('pega o desenho de cima (mais recente)', () => {
    const below = { id: 1, ...drawing('rect', [0, 0, 5, 5]) }
    const above = { id: 2, ...drawing('circle', [2, 2, 3, 2]) }
    expect(drawingAt([below, above], { x: 2, y: 2 }, 0.1)?.id).toBe(2)
    expect(drawingAt([below, above], { x: 4.5, y: 4.5 }, 0.1)?.id).toBe(1)
    expect(drawingAt([below, above], { x: 9, y: 9 }, 0.1)).toBeNull()
  })
})

describe('canEraseDrawing', () => {
  it('Mestre apaga qualquer um; Jogador, os seus', () => {
    expect(canEraseDrawing(true, { authorId: 2 }, 1)).toBe(true)
    expect(canEraseDrawing(false, { authorId: 1 }, 1)).toBe(true)
    expect(canEraseDrawing(false, { authorId: 2 }, 1)).toBe(false)
  })
})
