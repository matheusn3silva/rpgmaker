import { describe, test, expect } from 'vitest'
import { calculateSpark, isSparkAttribute, sparkFormulaLabel } from '@/utils/spark'

const attrs = { constitution: 10, dexterity: 10, intelligence: 10, power: 10 }

describe('calculateSpark', () => {
  test('CON (Ashen)', () => {
    expect(calculateSpark('constitution', { ...attrs, constitution: 16, power: 12 })).toBe(14)
  })

  test('DES (Shard)', () => {
    expect(calculateSpark('dexterity', { ...attrs, dexterity: 18, power: 8 })).toBe(13)
  })

  test('INT (Lumen)', () => {
    expect(calculateSpark('intelligence', { ...attrs, intelligence: 17, power: 12 })).toBe(14)
  })

  test('arredonda para baixo', () => {
    expect(calculateSpark('constitution', { ...attrs, constitution: 15, power: 10 })).toBe(12)
  })

  test('trata campo vazio como 0 durante a digitação', () => {
    expect(calculateSpark('constitution', { ...attrs, constitution: NaN, power: 10 })).toBe(5)
  })
})

describe('atributo da Centelha', () => {
  test('só CON, DES ou INT; texto da fórmula', () => {
    expect(isSparkAttribute('dexterity')).toBe(true)
    expect(isSparkAttribute('power')).toBe(false)
    expect(sparkFormulaLabel('intelligence')).toBe('(INT + POD) ÷ 2')
  })
})
