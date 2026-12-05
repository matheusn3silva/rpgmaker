import { emptyNpc, normalizeNpc, npcOf, NPC_LIMITS } from './npc-sheet'

describe('normalizeNpc', () => {
  it('Personagem não tem ficha de NPC', () => {
    expect(normalizeNpc('PERSONAGEM', emptyNpc('IMPORTANTE'))).toBeNull()
  })

  it('NPC sem ficha vira um Secundário vazio, com relação desconhecida', () => {
    expect(normalizeNpc('NPC', undefined)).toEqual(emptyNpc('SECUNDARIO'))
    expect(normalizeNpc('NPC', undefined)!.relation).toBe('DESCONHECIDA')
  })

  it('Secundário: um segredo só e sem os campos do Importante', () => {
    const npc = normalizeNpc('NPC', {
      ...emptyNpc('SECUNDARIO'),
      secrets: [' Deve dinheiro ', 'Outro'],
      storyRole: 'Informante',
      connections: [{ name: 'Guarda', nature: 'irmão' }],
      hooks: [{ character: 'Iris', hook: 'salvou a vida dela' }],
    })!
    expect(npc.secrets).toEqual(['Deve dinheiro'])
    expect(npc).toMatchObject({ storyRole: '', connections: [], hooks: [], arc: '', background: '' })
  })

  it('Importante: mantém segredos, conexões e ganchos (sem linhas vazias, até o limite)', () => {
    const npc = normalizeNpc('NPC', {
      ...emptyNpc('IMPORTANTE'),
      secrets: ['a', '', 'b', 'c', 'd', 'e', 'f'],
      connections: [{ name: ' Ordem Cinzenta ', nature: 'líder' }, { name: '', nature: 'sem nome' }],
      hooks: [{ character: 'Iris', hook: 'dívida antiga' }, { character: '', hook: '' }],
      arc: ' Trai o grupo no fim ',
    })!
    expect(npc.secrets).toHaveLength(NPC_LIMITS.secrets)
    expect(npc.connections).toEqual([{ name: 'Ordem Cinzenta', nature: 'líder' }])
    expect(npc.hooks).toEqual([{ character: 'Iris', hook: 'dívida antiga' }])
    expect(npc.arc).toBe('Trai o grupo no fim')
  })

  it('valores estranhos voltam ao padrão; Defesa fica entre 0 e o máximo', () => {
    const npc = normalizeNpc('NPC', {
      importance: 'CHEFE' as never,
      relation: 'AMIGO' as never,
      defense: 5000,
      attacks: [{ name: 'Faca', damage: '1d4', effect: '' }, { name: ' ', damage: '1d6', effect: '' }],
    })!
    expect(npc).toMatchObject({ importance: 'SECUNDARIO', relation: 'DESCONHECIDA', defense: NPC_LIMITS.maxStat })
    expect(npc.attacks).toEqual([{ name: 'Faca', damage: '1d4', effect: '' }])
    expect(normalizeNpc('NPC', { defense: Number.NaN })!.defense).toBeNull()
  })
})

describe('npcOf (JSON do banco)', () => {
  it('lê só de NPCs e tolera JSON ausente ou estranho', () => {
    expect(npcOf('PERSONAGEM', { importance: 'IMPORTANTE' })).toBeNull()
    expect(npcOf('NPC', null)).toEqual(emptyNpc())
    expect(npcOf('NPC', [1, 2])).toEqual(emptyNpc())
    expect(npcOf('NPC', { importance: 'IMPORTANTE', arc: 'x' })).toMatchObject({ importance: 'IMPORTANTE', arc: 'x' })
  })
})
