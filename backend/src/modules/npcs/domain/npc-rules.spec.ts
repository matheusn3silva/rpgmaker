import { DEFAULT_NPC_CATEGORY, NPC_CATEGORIES, NPC_ENTITY_LIMITS, tokenFromNpc } from './npc-rules'

describe('tokenFromNpc', () => {
  const guard = { id: 4, name: 'Capitão Rhys', maxHp: 18, dexterity: 12 }

  it('copia o nome, a Vida e a DES do NPC e guarda de onde veio', () => {
    expect(tokenFromNpc(guard)).toEqual({ name: 'Capitão Rhys', maxHp: 18, dexterity: 12, npcId: 4 })
  })

  it('aceita outro nome na hora de colocar (em branco usa o do NPC; longo é cortado)', () => {
    expect(tokenFromNpc(guard, { name: 'Capitão Rhys 2' }).name).toBe('Capitão Rhys 2')
    expect(tokenFromNpc(guard, { name: '  ' }).name).toBe('Capitão Rhys')
    expect(tokenFromNpc(guard, { name: 'x'.repeat(80) }).name).toHaveLength(NPC_ENTITY_LIMITS.name)
  })
})

describe('categoria do NPC', () => {
  it('Vilão, Aliado ou Neutro; o padrão é Neutro', () => {
    expect(NPC_CATEGORIES).toEqual(['VILAO', 'ALIADO', 'NEUTRO'])
    expect(DEFAULT_NPC_CATEGORY).toBe('NEUTRO')
  })
})
