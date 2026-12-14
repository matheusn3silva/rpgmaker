import { describe, expect, it } from 'vitest'
import { dieShape, faceTone, randomFace, rollFaces, rollLines } from '@/domain/dice-tray'
import type { RollResult } from '@/types/play.types'

describe('animação', () => {
  const roll: RollResult = {
    formula: '2d20kh1+1d4+2',
    total: 21,
    terms: [
      { kind: 'dice', sign: 1, count: 2, sides: 20, keep: { mode: 'kh', count: 1 }, rolls: [15, 3], kept: [true, false], subtotal: 15 },
      { kind: 'dice', sign: 1, count: 1, sides: 4, rolls: [4], kept: [true], subtotal: 4 },
      { kind: 'flat', sign: 1, value: 2, subtotal: 2 },
    ],
  }

  it('lista os dados na ordem, marcando os que não contam', () => {
    expect(rollFaces(roll)).toEqual([
      { sides: 20, value: 15, kept: true },
      { sides: 20, value: 3, kept: false },
      { sides: 4, value: 4, kept: true },
    ])
  })

  it('número aleatório da animação fica entre 1 e os lados', () => {
    expect(randomFace(6, () => 0)).toBe(1)
    expect(randomFace(6, () => 0.9999)).toBe(6)
  })

  it('formato de cada dado', () => {
    expect(dieShape(20)).toBe('d20')
    expect(dieShape(6)).toBe('d6')
    expect(dieShape(7)).toBe('round')
    expect(dieShape(3)).toBe('round')
  })

  it('dados maiores que o d20 usam o desenho do d20', () => {
    expect(dieShape(22)).toBe('d20')
    expect(dieShape(100)).toBe('d20')
  })

  it('destaca o 20 e o 1 natural do d20 que conta', () => {
    expect(faceTone({ sides: 20, value: 20, kept: true })).toBe('critical')
    expect(faceTone({ sides: 20, value: 1, kept: true })).toBe('fumble')
    expect(faceTone({ sides: 20, value: 1, kept: false })).toBeNull()
    expect(faceTone({ sides: 6, value: 6, kept: true })).toBeNull()
  })
})

describe('animação da rolagem repetida (3#1d20+3)', () => {
  const line = (value: number): RollResult => ({
    formula: '1d20+3',
    total: value + 3,
    terms: [
      { kind: 'dice', sign: 1, count: 1, sides: 20, rolls: [value], kept: [true], subtotal: value },
      { kind: 'flat', sign: 1, value: 3, subtotal: 3 },
    ],
  })
  const repeated: RollResult = { ...line(14), formula: '3#1d20+3', repeat: [line(14), line(9), line(8)] }

  it('uma linha por repetição, com os dados e o total de cada uma', () => {
    expect(rollLines(repeated)).toEqual([
      { faces: [{ sides: 20, value: 14, kept: true }], total: 17 },
      { faces: [{ sides: 20, value: 9, kept: true }], total: 12 },
      { faces: [{ sides: 20, value: 8, kept: true }], total: 11 },
    ])
  })

  it('enquanto rola, gira os dados de todas as repetições', () => {
    expect(rollFaces(repeated).map((f) => f.value)).toEqual([14, 9, 8])
  })

  it('rolagem comum não tem linhas', () => {
    expect(rollLines(line(5))).toBeNull()
  })
})
