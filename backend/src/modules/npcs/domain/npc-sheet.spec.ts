import { emptyNpc, normalizeNpcSheet, npcSheetOf, NPC_LIMITS, pickSheetFields } from './npc-sheet'

describe('normalizeNpcSheet', () => {
  it('sem ficha vira um Secundário vazio, com relação desconhecida', () => {
    expect(normalizeNpcSheet(undefined)).toEqual(emptyNpc('SECUNDARIO'))
    expect(normalizeNpcSheet(null).relation).toBe('DESCONHECIDA')
  })

  it('Secundário: um segredo só e sem os campos do Importante', () => {
    const npc = normalizeNpcSheet({
      ...emptyNpc('SECUNDARIO'),
      secrets: [' Deve dinheiro ', 'Outro'],
      storyRole: 'Informante',
      connections: [{ name: 'Guarda', nature: 'irmão' }],
      hooks: [{ character: 'Iris', hook: 'salvou a vida dela' }],
    })
    expect(npc.secrets).toEqual(['Deve dinheiro'])
    expect(npc).toMatchObject({ storyRole: '', connections: [], hooks: [], arc: '', background: '' })
  })

  it('Importante: mantém segredos, conexões e ganchos (sem linhas vazias, até o limite)', () => {
    const npc = normalizeNpcSheet({
      ...emptyNpc('IMPORTANTE'),
      secrets: ['a', '', 'b', 'c', 'd', 'e', 'f'],
      connections: [{ name: ' Ordem Cinzenta ', nature: 'líder' }, { name: '', nature: 'sem nome' }],
      hooks: [{ character: 'Iris', hook: 'dívida antiga' }, { character: '', hook: '' }],
      arc: ' Trai o grupo no fim ',
    })
    expect(npc.secrets).toHaveLength(NPC_LIMITS.secrets)
    expect(npc.connections).toEqual([{ name: 'Ordem Cinzenta', nature: 'líder' }])
    expect(npc.hooks).toEqual([{ character: 'Iris', hook: 'dívida antiga' }])
    expect(npc.arc).toBe('Trai o grupo no fim')
  })

  it('valores estranhos voltam ao padrão; Defesa fica entre 0 e o máximo', () => {
    const npc = normalizeNpcSheet({
      importance: 'CHEFE' as never,
      relation: 'AMIGO' as never,
      defense: 5000,
      attacks: [{ name: 'Faca', damage: '1d4', effect: '' }, { name: ' ', damage: '1d6', effect: '' }],
    })
    expect(npc).toMatchObject({ importance: 'SECUNDARIO', relation: 'DESCONHECIDA', defense: NPC_LIMITS.maxStat })
    expect(npc.attacks).toEqual([{ name: 'Faca', damage: '1d4', effect: '' }])
    expect(normalizeNpcSheet({ defense: Number.NaN }).defense).toBeNull()
  })

  it('as Notas do Mestre aceitam mais texto que os outros campos', () => {
    const notes = 'x'.repeat(NPC_LIMITS.notes + 10)
    expect(normalizeNpcSheet({ notes }).notes).toHaveLength(NPC_LIMITS.notes)
    expect(NPC_LIMITS.notes).toBeGreaterThan(NPC_LIMITS.longText)
  })
})

describe('npcSheetOf (JSON do banco)', () => {
  it('tolera JSON ausente ou estranho', () => {
    expect(npcSheetOf(null)).toEqual(emptyNpc())
    expect(npcSheetOf([1, 2])).toEqual(emptyNpc())
    expect(npcSheetOf({ importance: 'IMPORTANTE', arc: 'x' })).toMatchObject({ importance: 'IMPORTANTE', arc: 'x' })
  })
})

describe('pickSheetFields', () => {
  it('pega só os campos da ficha que vieram (nome e Vida não são da ficha)', () => {
    expect(pickSheetFields({ importance: 'IMPORTANTE', notes: 'a', name: 'Gale', maxHp: 3 } as never)).toEqual({ importance: 'IMPORTANTE', notes: 'a' })
    expect(pickSheetFields({ defense: null } as never)).toEqual({ defense: null })
  })
})
