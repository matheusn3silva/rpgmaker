import { COMBAT_LIMITS, defenseReduction, normalizeAttacks, normalizePulseAbilities, statOf } from './combat-sheet'

describe('parte de combate das fichas (Defesas, Acerto, ataques e Habilidades de Pulso)', () => {
  it('a cada 3 pontos de Defesa, 1 de dano a menos (para baixo)', () => {
    expect(defenseReduction(null)).toBe(0)
    expect(defenseReduction(2)).toBe(0)
    expect(defenseReduction(3)).toBe(1)
    expect(defenseReduction(11)).toBe(3)
  })

  it('números da ficha: inteiros de 0 a 999, ou em branco', () => {
    expect(statOf(12.4)).toBe(12)
    expect(statOf(-1)).toBe(0)
    expect(statOf(5000)).toBe(COMBAT_LIMITS.maxStat)
    expect(statOf('12')).toBeNull()
    expect(statOf(undefined)).toBeNull()
  })

  it('ataques: Acerto próprio opcional; tira os sem nome e o que não é ataque', () => {
    expect(normalizeAttacks([{ name: ' Mordida ', hit: 14, damage: '1d6', effect: '' }, { name: '' }, 'x', { name: 'Garra', damage: '1d4' }])).toEqual([
      { name: 'Mordida', hit: 14, damage: '1d6', effect: '' },
      { name: 'Garra', hit: null, damage: '1d4', effect: '' },
    ])
    expect(normalizeAttacks(null)).toEqual([])
  })

  it('Habilidade de Pulso: custo de 1 até os Pulsos; aprimoramento só com Pulso de Brasa', () => {
    const rules = { max: 3, pulses: 3, emberPulses: 2, costs: true }
    const [a, b] = normalizePulseAbilities(
      [
        { name: 'Grito', effect: 'Medo', cost: 0, upgradeCost: 5, upgrade: 'Medo em área' },
        { name: 'Salto', hit: 13, effect: '', cost: 2, upgradeCost: 1, upgrade: '  ' },
      ],
      rules,
    )
    expect(a).toEqual({ name: 'Grito', hit: null, effect: 'Medo', cost: 1, upgradeCost: 2, upgrade: 'Medo em área' })
    expect(b).toEqual({ name: 'Salto', hit: 13, effect: '', cost: 2, upgradeCost: 0, upgrade: '' })
    // Sem escolha de custo (Mini-chefe), custa 1; sem Pulso, não há habilidades
    expect(normalizePulseAbilities([{ name: 'Grito', cost: 3 }], { ...rules, costs: false })[0]?.cost).toBe(1)
    expect(normalizePulseAbilities([{ name: 'Grito' }], { ...rules, pulses: 0 })).toEqual([])
  })
})
