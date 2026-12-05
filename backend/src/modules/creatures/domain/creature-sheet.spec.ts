import { clampUses, emptySheet, normalizeSheet, type CreatureSheet } from './creature-sheet'

const full: CreatureSheet = {
  kind: 'CHEFE',
  description: ' Senhor da torre ',
  storyRole: 'Vilão do arco 1',
  defense: 14,
  movement: 8,
  pulses: 5,
  emberPulses: 4,
  spark: 20,
  embers: 6,
  attacks: [
    { name: ' Garra ', damage: '1d8+2', effect: 'Sangramento' },
    { name: '  ', damage: '1d4', effect: '' },
  ],
  abilities: [
    { kind: 'PULSO', name: 'Grito', effect: 'Medo 2 turnos' },
    { kind: 'PULSO', name: 'Salto', effect: '' },
    { kind: 'PULSO', name: 'Rugido', effect: '' },
    { kind: 'PULSO', name: 'Quarta', effect: '' },
    { kind: 'PULSO_BRASA', name: 'Chama Negra', effect: '2d6 de fogo' },
    { kind: 'CENTELHA', name: 'Lança', effect: '1d10', cost: 3 },
  ],
  effects: [{ name: 'Medo', text: 'Alvo foge por 2 turnos' }],
}

describe('ficha do bestiário', () => {
  it('Chefão: 2 a 3 Pulsos, até 2 Pulsos de Brasa, até 3 habilidades de Pulso; tira linhas vazias', () => {
    const sheet = normalizeSheet(full)
    expect(sheet.pulses).toBe(3)
    expect(sheet.emberPulses).toBe(2)
    expect(sheet.description).toBe('Senhor da torre')
    expect(sheet.attacks).toEqual([{ name: 'Garra', damage: '1d8+2', effect: 'Sangramento' }])
    expect(sheet.abilities.filter((a) => a.kind === 'PULSO').map((a) => a.name)).toEqual(['Grito', 'Salto', 'Rugido'])
    expect(sheet.abilities.find((a) => a.kind === 'CENTELHA')).toEqual({ kind: 'CENTELHA', name: 'Lança', effect: '1d10', cost: 3, upgradeCost: 0, upgrade: '' })
    expect(normalizeSheet({ ...full, pulses: 0 }).pulses).toBe(2)
    // Sem usos de Pulso de Brasa, as habilidades de Pulso de Brasa saem
    expect(normalizeSheet({ ...full, emberPulses: 0 }).abilities.some((a) => a.kind === 'PULSO_BRASA')).toBe(false)
  })

  it('Mini-chefe: exatamente 1 Pulso e 1 habilidade de Pulso; sem Brasa, Centelha nem papel na história', () => {
    const sheet = normalizeSheet({ ...full, kind: 'MINI_CHEFE' })
    expect(sheet.pulses).toBe(1)
    expect(sheet.emberPulses).toBe(0)
    expect(sheet.abilities).toEqual([{ kind: 'PULSO', name: 'Grito', effect: 'Medo 2 turnos' }])
    expect(sheet.storyRole).toBe('')
    expect(sheet.spark).toBeNull()
    expect(sheet.embers).toBeNull()
  })

  it('Monstro comum: sem Pulso e sem habilidades; os ataques e efeitos ficam', () => {
    const sheet = normalizeSheet({ ...full, kind: 'MONSTRO' })
    expect(sheet.pulses).toBe(0)
    expect(sheet.abilities).toEqual([])
    expect(sheet.attacks).toHaveLength(1)
    expect(sheet.effects).toHaveLength(1)
  })

  it('ficha vazia começa no mínimo de Pulsos do tipo', () => {
    expect(emptySheet().pulses).toBe(0)
    expect(emptySheet('MINI_CHEFE').pulses).toBe(1)
    expect(emptySheet('CHEFE').pulses).toBe(2)
  })

  it('usos de Pulso gastos ficam entre 0 e o máximo', () => {
    expect(clampUses(2, 3)).toBe(2)
    expect(clampUses(5, 3)).toBe(3)
    expect(clampUses(-1, 3)).toBe(0)
  })
})
