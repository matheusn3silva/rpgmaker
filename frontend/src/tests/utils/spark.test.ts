import { describe, test, expect } from 'vitest'
import { calculateSpark } from '@/utils/spark'

const attrs = { constitution: 10, dexterity: 10, intelligence: 10, power: 10 }

describe('calculateSpark', () => {
  test('Ashen usa Constituição', () => {
    expect(calculateSpark('ASHEN', { ...attrs, constitution: 16, power: 12 })).toBe(14)
  })

  test('Shard usa Destreza', () => {
    expect(calculateSpark('SHARD', { ...attrs, dexterity: 18, power: 8 })).toBe(13)
  })

  test('Lumen usa Inteligência', () => {
    expect(calculateSpark('LUMEN', { ...attrs, intelligence: 17, power: 12 })).toBe(14)
  })

  test('arredonda para baixo', () => {
    expect(calculateSpark('ASHEN', { ...attrs, constitution: 15, power: 10 })).toBe(12)
  })

  test('trata campo vazio como 0 durante a digitação', () => {
    expect(calculateSpark('ASHEN', { ...attrs, constitution: NaN, power: 10 })).toBe(5)
  })
})
