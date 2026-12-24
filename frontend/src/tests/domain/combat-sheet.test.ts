import { describe, expect, it } from 'vitest'
import {
  cleanAttacks,
  cleanPulseAbilities,
  defenseLabel,
  defenseReduction,
  emberPulsesLabel,
  hitOf,
  newAttack,
  newPulseAbility,
  pulsesLabel,
  pulseUseLabel,
  pulseUseProblem,
  statInput,
} from '@/domain/combat-sheet'

describe('Defesa (a cada 3 pontos, 1 de dano a menos)', () => {
  it('arredonda para baixo e ignora o vazio', () => {
    expect(defenseReduction(null)).toBe(0)
    expect(defenseReduction(2)).toBe(0)
    expect(defenseReduction(3)).toBe(1)
    expect(defenseReduction(11)).toBe(3)
    expect(defenseReduction(-6)).toBe(0)
  })

  it('o rótulo mostra o dano que tira', () => {
    expect(defenseLabel('Defesa Física', 9)).toBe('Defesa Física 9 (−3 de dano)')
    expect(defenseLabel('Defesa Física', 2)).toBe('Defesa Física 2')
  })
})

describe('Valor de Acerto', () => {
  it('o ataque usa o próprio Acerto ou o da ficha', () => {
    expect(hitOf(15, 12)).toBe(15)
    expect(hitOf(null, 12)).toBe(12)
    expect(hitOf(null, null)).toBeNull()
  })

  it('campo digitado: vazio = null; senão, inteiro de 0 a 999', () => {
    expect(statInput('')).toBeNull()
    expect(statInput(null)).toBeNull()
    expect(statInput('12.4')).toBe(12)
    expect(statInput(-3)).toBe(0)
    expect(statInput(5000)).toBe(999)
    expect(statInput('abc')).toBeNull()
  })
})

describe('ataques', () => {
  it('aparados e sem as linhas sem nome; no formulário, ficam como estão', () => {
    const list = [{ name: ' Mordida ', hit: 14, damage: ' 1d6 ', effect: ' Sangra ' }, newAttack()]
    expect(cleanAttacks(list)).toEqual([{ name: 'Mordida', hit: 14, damage: '1d6', effect: 'Sangra' }])
    expect(cleanAttacks(list, true)).toBe(list)
  })
})

describe('Habilidades de Pulso', () => {
  const grito = { name: ' Grito ', hit: null, effect: ' 2d6 ', cost: 3, upgradeCost: 2, upgrade: ' Em área ' }

  it('a ficha sem Pulso não tem habilidades', () => {
    expect(cleanPulseAbilities([grito], { max: 0, pulses: 0, emberPulses: 0, costs: false })).toEqual([])
    expect(cleanPulseAbilities([grito], { max: 3, pulses: 0, emberPulses: 0, costs: true })).toEqual([])
  })

  it('Mini-chefe: uma só, custa 1 Pulso e não tem aprimoramento', () => {
    const list = cleanPulseAbilities([grito, { ...grito, name: 'Outra' }], { max: 1, pulses: 1, emberPulses: 0, costs: false })
    expect(list).toEqual([{ name: 'Grito', hit: null, effect: '2d6', cost: 1, upgradeCost: 0, upgrade: '' }])
  })

  it('Chefão: custo até os Pulsos e aprimoramento até os Pulsos de Brasa', () => {
    const [a] = cleanPulseAbilities([grito], { max: 3, pulses: 2, emberPulses: 1, costs: true })
    expect(a).toEqual({ name: 'Grito', hit: null, effect: '2d6', cost: 2, upgradeCost: 1, upgrade: 'Em área' })
    // Aprimoramento sem texto: não tem
    const [b] = cleanPulseAbilities([{ ...grito, upgrade: '  ' }], { max: 3, pulses: 3, emberPulses: 2, costs: true })
    expect(b).toMatchObject({ cost: 3, upgradeCost: 0, upgrade: '' })
  })

  it('no formulário, mantém as linhas sem nome e o texto como está', () => {
    const blank = newPulseAbility()
    const list = cleanPulseAbilities([blank, grito], { max: 3, pulses: 2, emberPulses: 2, costs: true }, true)
    expect(list).toHaveLength(2)
    expect(list[1]).toMatchObject({ name: ' Grito ', upgrade: ' Em área ', cost: 2, upgradeCost: 2 })
  })
})

describe('uso na mesa', () => {
  const ability = { name: 'Grito', cost: 2, upgradeCost: 1, upgrade: 'Em área' }

  it('faltam Pulsos ou Pulsos de Brasa', () => {
    expect(pulseUseProblem(ability, { pulses: { used: 0, max: 3 }, emberPulses: null })).toBeNull()
    expect(pulseUseProblem(ability, { pulses: { used: 2, max: 3 }, emberPulses: null })).toContain('Sem Pulsos')
    expect(pulseUseProblem(ability, { pulses: null, emberPulses: null })).toContain('Sem Pulsos')
    expect(pulseUseProblem(ability, { pulses: { used: 0, max: 3 }, emberPulses: { used: 0, max: 1 } }, true)).toBeNull()
    expect(pulseUseProblem(ability, { pulses: { used: 0, max: 3 }, emberPulses: { used: 1, max: 1 } }, true)).toContain('Pulsos de Brasa')
    expect(pulseUseProblem({ ...ability, upgrade: '' }, { pulses: { used: 0, max: 3 }, emberPulses: { used: 0, max: 1 } }, true)).toContain('não tem aprimoramento')
  })

  it('o chat mostra o custo', () => {
    expect(pulseUseLabel(ability)).toBe('Grito (2 Pulsos)')
    expect(pulseUseLabel({ ...ability, cost: 1 }, true)).toBe('Grito (1 Pulso + 1 Pulso de Brasa)')
    expect(pulsesLabel(3)).toBe('3 Pulsos')
    expect(emberPulsesLabel(2)).toBe('2 Pulsos de Brasa')
  })
})
