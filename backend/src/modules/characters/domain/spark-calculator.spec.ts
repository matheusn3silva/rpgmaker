import { SparkCalculator } from './spark-calculator'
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
  it('Ashen usa Constituição + Poder', () => {
    expect(SparkCalculator.calculate('ASHEN', { ...base, constitution: 16, power: 12 })).toBe(14)
  })

  it('Ashen não usa mais a Força', () => {
    expect(SparkCalculator.calculate('ASHEN', { ...base, strength: 30, constitution: 10, power: 10 })).toBe(10)
  })

  it('Shard usa Destreza + Poder', () => {
    expect(SparkCalculator.calculate('SHARD', { ...base, dexterity: 18, power: 8 })).toBe(13)
  })

  it('Lumen usa Inteligência + Poder', () => {
    expect(SparkCalculator.calculate('LUMEN', { ...base, intelligence: 20, power: 14 })).toBe(17)
  })

  it('arredonda para baixo quando a soma é ímpar', () => {
    expect(SparkCalculator.calculate('ASHEN', { ...base, constitution: 15, power: 10 })).toBe(12)
  })

  it('ignora os atributos que não são do arquétipo', () => {
    const lumen = { ...base, strength: 99, dexterity: 99, intelligence: 10, power: 10 }
    expect(SparkCalculator.calculate('LUMEN', lumen)).toBe(10)
  })
})
