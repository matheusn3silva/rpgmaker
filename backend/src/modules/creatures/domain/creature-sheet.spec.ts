import { clampUses, emptySheet, normalizeSheet, notesFor, type CreatureSheet } from './creature-sheet'

const ability = (name: string, extra: Partial<CreatureSheet['abilities'][number]> = {}) => ({
  name,
  hit: null,
  effect: '',
  cost: 1,
  upgradeCost: 0,
  upgrade: '',
  ...extra,
})

const full: CreatureSheet = {
  kind: 'CHEFE',
  description: ' Senhor da torre ',
  storyRole: 'Vilão do arco 1',
  physicalDefense: 14,
  supernaturalDefense: 9,
  movement: 8,
  hitValue: 12,
  pulses: 5,
  emberPulses: 4,
  attacks: [
    { name: ' Garra ', hit: 15, damage: '1d8+2', effect: 'Sangramento' },
    { name: '  ', hit: null, damage: '1d4', effect: '' },
  ],
  abilities: [
    ability('Grito', { effect: 'Medo 2 turnos', cost: 2, upgradeCost: 1, upgrade: 'Medo 4 turnos' }),
    ability('Salto', { hit: 14, cost: 9 }),
    ability('Rugido'),
    ability('Quarta'),
  ],
  effects: [{ name: 'Medo', text: 'Alvo foge por 2 turnos' }],
}

describe('ficha do bestiário (PDFs de 2026-12-24)', () => {
  it('Chefão: 2 a 3 Pulsos, até 2 Pulsos de Brasa, até 3 Habilidades de Pulso com custo e aprimoramento', () => {
    const sheet = normalizeSheet(full)
    expect(sheet).toMatchObject({ pulses: 3, emberPulses: 2, description: 'Senhor da torre', physicalDefense: 14, supernaturalDefense: 9, hitValue: 12 })
    expect(sheet.attacks).toEqual([{ name: 'Garra', hit: 15, damage: '1d8+2', effect: 'Sangramento' }])
    expect(sheet.abilities.map((a) => a.name)).toEqual(['Grito', 'Salto', 'Rugido'])
    expect(sheet.abilities[0]).toEqual(ability('Grito', { effect: 'Medo 2 turnos', cost: 2, upgradeCost: 1, upgrade: 'Medo 4 turnos' }))
    // O custo não passa dos Pulsos da ficha
    expect(sheet.abilities[1]).toMatchObject({ hit: 14, cost: 3 })
    expect(normalizeSheet({ ...full, pulses: 0 }).pulses).toBe(2)
  })

  it('Chefão sem Pulso de Brasa: as habilidades perdem o aprimoramento', () => {
    expect(normalizeSheet({ ...full, emberPulses: 0 }).abilities[0]).toMatchObject({ upgradeCost: 0, upgrade: '' })
  })

  it('Mini-chefe: exatamente 1 Pulso e 1 Habilidade de Pulso, que custa 1 e não tem aprimoramento', () => {
    const sheet = normalizeSheet({ ...full, kind: 'MINI_CHEFE' })
    expect(sheet).toMatchObject({ pulses: 1, emberPulses: 0, storyRole: '' })
    expect(sheet.abilities).toEqual([ability('Grito', { effect: 'Medo 2 turnos' })])
  })

  it('Monstro comum: sem Pulso e sem habilidades; os ataques e efeitos ficam', () => {
    const sheet = normalizeSheet({ ...full, kind: 'MONSTRO' })
    expect(sheet.pulses).toBe(0)
    expect(sheet.abilities).toEqual([])
    expect(sheet.attacks).toHaveLength(1)
    expect(sheet.effects).toHaveLength(1)
  })

  it('lê as habilidades salvas antes dos PDFs: Centelha sai e o Pulso de Brasa vira o aprimoramento', () => {
    const legacy = [
      { kind: 'PULSO', name: 'Grito', effect: 'Medo' },
      { kind: 'PULSO_BRASA', name: 'Chama Negra', effect: '2d6 de fogo' },
      { kind: 'CENTELHA', name: 'Lança', effect: '1d10', cost: 3 },
      { kind: 'PULSO', name: 'Salto', effect: '' },
    ] as unknown as CreatureSheet['abilities']
    const sheet = normalizeSheet({ ...full, abilities: legacy })
    expect(sheet.abilities).toEqual([
      ability('Grito', { effect: 'Medo', upgradeCost: 1, upgrade: 'Chama Negra: 2d6 de fogo' }),
      ability('Salto'),
    ])
  })

  it('números da ficha ficam entre 0 e 999 (ou em branco)', () => {
    const sheet = normalizeSheet({ ...full, physicalDefense: 5000, supernaturalDefense: -3, hitValue: Number.NaN })
    expect(sheet).toMatchObject({ physicalDefense: 999, supernaturalDefense: 0, hitValue: null })
  })

  it('Notas do Mestre: só o Chefão tem', () => {
    expect(notesFor('CHEFE', 'Fase 2 com 10 de Vida')).toBe('Fase 2 com 10 de Vida')
    expect(notesFor('MINI_CHEFE', 'x')).toBe('')
    expect(notesFor('MONSTRO', 'x')).toBe('')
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
