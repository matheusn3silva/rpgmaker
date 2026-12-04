import { describe, expect, it } from 'vitest'
import { arrowStep, cellAt, clampGridSize, isOccupied, nextCellSize, withTokenAt } from '@/domain/board'

describe('cellAt', () => {
  it('converte pixels em casa', () => {
    expect(cellAt(0, 0, 48, 10, 10)).toEqual({ x: 0, y: 0 })
    expect(cellAt(47, 48, 48, 10, 10)).toEqual({ x: 0, y: 1 })
    expect(cellAt(100, 200, 48, 10, 10)).toEqual({ x: 2, y: 4 })
  })

  it('soltar fora da grade prende na borda', () => {
    expect(cellAt(-30, 9999, 48, 10, 6)).toEqual({ x: 0, y: 5 })
    expect(cellAt(9999, -1, 48, 10, 6)).toEqual({ x: 9, y: 0 })
  })
})

describe('isOccupied', () => {
  const tokens = [{ id: 1, x: 1, y: 1 }]
  it('detecta outra peça e ignora a própria', () => {
    expect(isOccupied({ x: 1, y: 1 }, tokens)).toBe(true)
    expect(isOccupied({ x: 1, y: 1 }, tokens, 1)).toBe(false)
    expect(isOccupied({ x: 0, y: 1 }, tokens)).toBe(false)
  })
})

describe('arrowStep', () => {
  it('mapeia as setas', () => {
    expect(arrowStep('ArrowUp')).toEqual({ x: 0, y: -1 })
    expect(arrowStep('ArrowRight')).toEqual({ x: 1, y: 0 })
    expect(arrowStep('Enter')).toBeNull()
  })
})

describe('nextCellSize', () => {
  it('aproxima e afasta pelos níveis de zoom', () => {
    expect(nextCellSize(48, 1)).toBe(56)
    expect(nextCellSize(48, -1)).toBe(40)
  })

  it('não passa dos limites', () => {
    expect(nextCellSize(80, 1)).toBe(80)
    expect(nextCellSize(32, -1)).toBe(32)
  })

  it('valores fora da lista caem no nível mais próximo', () => {
    expect(nextCellSize(50, 1)).toBe(64)
    expect(nextCellSize(999, -1)).toBe(64)
  })
})

describe('clampGridSize', () => {
  it('mantém entre 5 e 60 e arredonda', () => {
    expect(clampGridSize(2)).toBe(5)
    expect(clampGridSize(100)).toBe(60)
    expect(clampGridSize(12.6)).toBe(13)
    expect(clampGridSize(Number.NaN)).toBe(5)
  })
})

describe('withTokenAt', () => {
  it('move só a peça indicada, sem alterar a lista original', () => {
    const tokens = [{ id: 1, x: 0, y: 0 }, { id: 2, x: 1, y: 0 }]
    const moved = withTokenAt(tokens, 2, { x: 5, y: 5 })
    expect(moved).toEqual([{ id: 1, x: 0, y: 0 }, { id: 2, x: 5, y: 5 }])
    expect(tokens[1]).toEqual({ id: 2, x: 1, y: 0 })
  })
})
