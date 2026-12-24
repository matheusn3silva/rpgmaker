import { emptyNpc, normalizeNpcSheet, npcSheetOf, NPC_LIMITS, pickSheetFields, type NpcSheet } from './npc-sheet'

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

  it('valores estranhos voltam ao padrão; as Defesas e o Acerto ficam entre 0 e o máximo', () => {
    const npc = normalizeNpcSheet({
      importance: 'CHEFE' as never,
      relation: 'AMIGO' as never,
      physicalDefense: 5000,
      supernaturalDefense: 6,
      hitValue: 12,
      attacks: [{ name: 'Faca', hit: 14, damage: '1d4', effect: '' }, { name: ' ', hit: null, damage: '1d6', effect: '' }],
    })
    expect(npc).toMatchObject({ importance: 'SECUNDARIO', relation: 'DESCONHECIDA', physicalDefense: NPC_LIMITS.maxStat, supernaturalDefense: 6, hitValue: 12 })
    expect(npc.attacks).toEqual([{ name: 'Faca', hit: 14, damage: '1d4', effect: '' }])
    expect(normalizeNpcSheet({ physicalDefense: Number.NaN }).physicalDefense).toBeNull()
  })

  it('a Defesa única de antes dos PDFs vale para as duas', () => {
    const legacy = { defense: 9 } as unknown as Partial<NpcSheet>
    expect(normalizeNpcSheet(legacy)).toMatchObject({ physicalDefense: 9, supernaturalDefense: 9 })
    expect(npcSheetOf({ defense: 4, physicalDefense: 2 })).toMatchObject({ physicalDefense: 2, supernaturalDefense: 4 })
  })

  it('Importante: Pulso (não tem, 2 ou 3), Pulso de Brasa e Habilidades de Pulso; o Secundário não tem', () => {
    const combat = {
      pulses: 1,
      emberPulses: 5,
      abilities: [{ name: 'Ordem', hit: null, effect: 'Aliados atacam', cost: 3, upgradeCost: 2, upgrade: 'Atacam duas vezes' }],
    }
    expect(normalizeNpcSheet({ importance: 'IMPORTANTE', ...combat })).toMatchObject({
      pulses: 2,
      emberPulses: 2,
      abilities: [{ name: 'Ordem', cost: 2, upgradeCost: 2, upgrade: 'Atacam duas vezes' }],
    })
    // Sem Pulso, sem Pulso de Brasa nem habilidades
    expect(normalizeNpcSheet({ importance: 'IMPORTANTE', ...combat, pulses: 0 })).toMatchObject({ pulses: 0, emberPulses: 0, abilities: [] })
    expect(normalizeNpcSheet({ importance: 'SECUNDARIO', ...combat })).toMatchObject({ pulses: 0, emberPulses: 0, abilities: [] })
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
    expect(pickSheetFields({ physicalDefense: null, pulses: 2 } as never)).toEqual({ physicalDefense: null, pulses: 2 })
  })
})
