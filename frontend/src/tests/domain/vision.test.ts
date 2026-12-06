import { describe, expect, it } from 'vitest'
import { mergeExplored, newSpans, pointInPolygon, pointVisible, polygonSpans, snapHalf, visibilityPolygon, wallAt, wallFromDrag } from '@/domain/vision'

const wall = (x1: number, y1: number, x2: number, y2: number, id = 'w') => ({ id, x1, y1, x2, y2 })
const square = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 0, y: 2 },
]

describe('paredes', () => {
  it('as pontas encaixam de meia em meia casa; sem comprimento não vale', () => {
    expect(snapHalf(2.26)).toBe(2.5)
    expect(wallFromDrag({ x: 0.1, y: 0.2 }, { x: 3.9, y: 0.2 })).toEqual({ x1: 0, y1: 0, x2: 4, y2: 0 })
    expect(wallFromDrag({ x: 1, y: 1 }, { x: 1.1, y: 1.2 })).toBeNull()
  })

  it('toque acerta a parede mais perto, dentro da tolerância', () => {
    const walls = [wall(0, 0, 4, 0, 'a'), wall(0, 1, 4, 1, 'b')]
    expect(wallAt(walls, { x: 2, y: 0.2 }, 0.3)?.id).toBe('a')
    expect(wallAt(walls, { x: 2, y: 0.8 }, 0.3)?.id).toBe('b')
    expect(wallAt(walls, { x: 2, y: 0.5 }, 0.3)).toBeNull()
  })
})

describe('linha de visão', () => {
  it('sem paredes, a visão é um círculo do raio', () => {
    const area = visibilityPolygon({ x: 0, y: 0 }, 5, [])
    expect(pointInPolygon({ x: 4.5, y: 0 }, area)).toBe(true)
    expect(pointInPolygon({ x: 5.5, y: 0 }, area)).toBe(false)
  })

  it('a parede esconde o que está atrás dela', () => {
    const area = visibilityPolygon({ x: 0.5, y: 0.5 }, 8, [wall(3, -5, 3, 5)])
    expect(pointInPolygon({ x: 2.5, y: 0.5 }, area)).toBe(true)
    expect(pointInPolygon({ x: 4, y: 0.5 }, area)).toBe(false)
    // Dá para ver pela ponta da parede (ela acaba em y = 5)
    expect(pointInPolygon({ x: 0.5, y: 7 }, area)).toBe(true)
  })

  it('numa sala fechada, só a sala aparece', () => {
    const room = [wall(-2, -2, 2, -2), wall(2, -2, 2, 2), wall(2, 2, -2, 2), wall(-2, 2, -2, -2)]
    const area = visibilityPolygon({ x: 0, y: 0 }, 10, room)
    expect(pointInPolygon({ x: 1.5, y: 1.5 }, area)).toBe(true)
    expect(pointInPolygon({ x: 3, y: 0 }, area)).toBe(false)
  })

  it('casas pelo centro dentro do polígono, em faixas', () => {
    expect(polygonSpans(square)).toEqual([0, 0, 1, 1, 0, 1])
    expect(polygonSpans([])).toEqual([])
  })

  it('peça à vista: revelada pelo Mestre ou dentro da visão', () => {
    expect(pointVisible({ x: 1, y: 1 }, [], false)).toBe(true)
    expect(pointVisible({ x: 1, y: 1 }, [square], true)).toBe(true)
    expect(pointVisible({ x: 5, y: 5 }, [square], true)).toBe(false)
  })
})

describe('penumbra', () => {
  it('junta faixas como o servidor', () => {
    expect(mergeExplored([0, 0, 2], [0, 3, 5, 0, 8, 9, -1, 4, 4])).toEqual([-1, 4, 4, 0, 0, 5, 0, 8, 9])
  })

  it('newSpans: só o que ainda não foi visto', () => {
    expect(newSpans([0, 2, 4], [0, 0, 6])).toEqual([0, 0, 1, 0, 5, 6])
    expect(newSpans([0, 0, 9], [0, 2, 3])).toEqual([])
    expect(newSpans([], [1, 0, 0])).toEqual([1, 0, 0])
    expect(newSpans([0, 1, 1, 0, 3, 3], [0, 0, 4])).toEqual([0, 0, 0, 0, 2, 2, 0, 4, 4])
  })
})
