import { isSparkAttribute, readSparkAttribute, SparkCalculator, sparkFormulaLabel } from './spark-calculator'
import type { AttributeValues } from './attributes'

const base: AttributeValues = {
  strength: 10,
  dexterity: 10,
  constitution: 10,
  intelligence: 10,
  education: 10,
  presence: 10,
  size: 10,
  power: 10,
}

describe('SparkCalculator', () => {
  it('CON + Poder (Ashen)', () => {
    expect(SparkCalculator.calculate('constitution', { ...base, constitution: 16, power: 12 })).toBe(14)
  })

  it('não usa a Força', () => {
    expect(SparkCalculator.calculate('constitution', { ...base, strength: 30, constitution: 10, power: 10 })).toBe(10)
  })

  it('DES + Poder (Shard)', () => {
    expect(SparkCalculator.calculate('dexterity', { ...base, dexterity: 18, power: 8 })).toBe(13)
  })

  it('INT + Poder (Lumen)', () => {
    expect(SparkCalculator.calculate('intelligence', { ...base, intelligence: 20, power: 14 })).toBe(17)
  })

  it('arredonda para baixo quando a soma é ímpar', () => {
    expect(SparkCalculator.calculate('constitution', { ...base, constitution: 15, power: 10 })).toBe(12)
  })

  it('ignora os atributos que não são o da classe', () => {
    const lumen = { ...base, strength: 99, dexterity: 99, intelligence: 10, power: 10 }
    expect(SparkCalculator.calculate('intelligence', lumen)).toBe(10)
  })
})

describe('atributo da Centelha', () => {
  it('só CON, DES ou INT', () => {
    expect(isSparkAttribute('dexterity')).toBe(true)
    expect(isSparkAttribute('strength')).toBe(false)
    expect(isSparkAttribute(null)).toBe(false)
    expect(readSparkAttribute('power')).toBeNull()
    expect(readSparkAttribute('intelligence')).toBe('intelligence')
  })

  it('texto da fórmula', () => {
    expect(sparkFormulaLabel('dexterity')).toBe('(DES + POD) ÷ 2')
  })
})
