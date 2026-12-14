import { CREATURE_LIMITS, tokenFromCreature } from './creature-rules'

describe('tokenFromCreature', () => {
  const wolf = { id: 7, name: 'Lobo Cinzento', maxHp: 14, dexterity: 15 }

  it('copia o nome, a Vida e a DES da criatura e guarda de onde veio', () => {
    expect(tokenFromCreature(wolf)).toEqual({ name: 'Lobo Cinzento', maxHp: 14, dexterity: 15, creatureId: 7 })
  })

  it('aceita outro nome (numerado) e outra Vida na hora de colocar', () => {
    expect(tokenFromCreature(wolf, { name: 'Lobo Cinzento 2', maxHp: 9 })).toEqual({ name: 'Lobo Cinzento 2', maxHp: 9, dexterity: 15, creatureId: 7 })
  })

  it('nome em branco usa o da criatura; nome longo é cortado no limite', () => {
    expect(tokenFromCreature(wolf, { name: '   ' }).name).toBe('Lobo Cinzento')
    expect(tokenFromCreature(wolf, { name: 'x'.repeat(80) }).name).toHaveLength(CREATURE_LIMITS.name)
  })
})
