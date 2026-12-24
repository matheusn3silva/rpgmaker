import { describe, expect, it } from 'vitest'
import {
  CATEGORY_INFO,
  npcCategory,
  countByImportance,
  emptyNpc,
  emptyNpcForm,
  filterByImportance,
  matchesNpcSystem,
  maxSecrets,
  NPC_LIMITS,
  npcInitiativeInput,
  npcPulseRules,
  npcPayload,
  npcSubtitle,
  npcSystemFilterOptions,
  npcToForm,
  searchNpcs,
  sheetPayload,
  usesPdfSheet,
  validateNpcForm,
} from '@/domain/npc'
import type { Npc, NpcSheet, NpcSystem } from '@/types/npc.types'
import type { SavedSheetField } from '@/types/system.types'

const full = (extra: Partial<NpcSheet> = {}): NpcSheet => ({
  ...emptyNpc('IMPORTANTE'),
  location: ' Porto Velho ',
  secrets: [' Trabalha para a Ordem ', '', 'Matou o irmão'],
  storyRole: ' Informante ',
  connections: [{ name: ' Ordem ', nature: 'líder' }, { name: '', nature: 'sem nome' }],
  hooks: [{ character: 'Iris', hook: ' dívida ' }, { character: '', hook: '' }],
  arc: 'Trai o grupo',
  attacks: [{ name: ' Faca ', hit: null, damage: '1d4', effect: '' }, { name: '', hit: 12, damage: '1d6', effect: '' }],
  ...extra,
})

const RHYS: Npc = {
  ...full(),
  id: 3,
  name: 'Capitão Rhys',
  occupation: 'Capitão da guarda',
  personality: 'Desconfiado',
  imageUrl: null,
  maxHp: 18,
  movement: 8,
  dexterity: 13,
  category: 'VILAO',
  world: { id: 2, name: 'Vael' },
  system: { id: 1, key: 'RPGMAKER', name: 'RPG Maker', official: true },
  systemSheet: {},
  onBoard: 1,
}

describe('ficha de NPC', () => {
  it('começa Secundário, com relação desconhecida e sem combate', () => {
    expect(emptyNpc()).toMatchObject({ importance: 'SECUNDARIO', relation: 'DESCONHECIDA', physicalDefense: null, supernaturalDefense: null, hitValue: null, attacks: [], secrets: [], pulses: 0, emberPulses: 0, abilities: [] })
  })

  it('Importante: envia sem espaços e sem linhas vazias', () => {
    expect(sheetPayload(full())).toMatchObject({
      location: 'Porto Velho',
      secrets: ['Trabalha para a Ordem', 'Matou o irmão'],
      storyRole: 'Informante',
      connections: [{ name: 'Ordem', nature: 'líder' }],
      hooks: [{ character: 'Iris', hook: 'dívida' }],
      attacks: [{ name: 'Faca', damage: '1d4', effect: '' }],
    })
  })

  it('Secundário: um segredo só e nada do que é do Importante', () => {
    const payload = sheetPayload(full({ importance: 'SECUNDARIO' }))
    expect(payload.secrets).toEqual(['Trabalha para a Ordem'])
    expect(payload).toMatchObject({ storyRole: '', background: '', arc: '', connections: [], hooks: [] })
    expect(maxSecrets('SECUNDARIO')).toBe(1)
    expect(maxSecrets('IMPORTANTE')).toBe(5)
  })

  it('Defesas e Valor de Acerto: vazios ficam null; número é arredondado e nunca negativo', () => {
    expect(sheetPayload(full({ physicalDefense: null })).physicalDefense).toBeNull()
    expect(sheetPayload(full({ physicalDefense: 12.6 })).physicalDefense).toBe(13)
    expect(sheetPayload(full({ supernaturalDefense: -3 })).supernaturalDefense).toBe(0)
    expect(sheetPayload(full({ hitValue: Number.NaN })).hitValue).toBeNull()
    expect(sheetPayload(full({ hitValue: 14 })).hitValue).toBe(14)
  })

  it('Pulso só no Importante: 2 ou 3 usos, Pulso de Brasa até 2 e as Habilidades de Pulso', () => {
    const ability = { name: ' Grito ', hit: null, effect: ' 2d6 de medo ', cost: 3, upgradeCost: 2, upgrade: ' Em área ' }
    const important = sheetPayload(full({ pulses: 2, emberPulses: 1, abilities: [ability, { ...ability, name: '' }] }))
    expect(important).toMatchObject({ pulses: 2, emberPulses: 1 })
    // Custo até os Pulsos e o aprimoramento até os Pulsos de Brasa; sem nome, sai
    expect(important.abilities).toEqual([{ name: 'Grito', hit: null, effect: '2d6 de medo', cost: 2, upgradeCost: 1, upgrade: 'Em área' }])
    // Sem Pulso de Brasa, o aprimoramento sai
    expect(sheetPayload(full({ pulses: 3, emberPulses: 0, abilities: [ability] })).abilities[0]).toMatchObject({ cost: 3, upgradeCost: 0, upgrade: '' })
    // Secundário (ou Importante sem Pulso): nada de Pulso
    expect(sheetPayload(full({ importance: 'SECUNDARIO', pulses: 2, emberPulses: 1, abilities: [ability] }))).toMatchObject({ pulses: 0, emberPulses: 0, abilities: [] })
    expect(sheetPayload(full({ pulses: 0, emberPulses: 2, abilities: [ability] }))).toMatchObject({ pulses: 0, emberPulses: 0, abilities: [] })
    expect(npcPulseRules({ importance: 'IMPORTANTE', pulses: 5, emberPulses: 1 })).toMatchObject({ max: 0, pulses: 0, emberPulses: 0 })
  })
})

describe('formulário do NPC', () => {
  it('NPC novo: Secundário, Vida 10, DES 10, Movimento em branco, sem mundo', () => {
    expect(emptyNpcForm()).toMatchObject({ name: '', importance: 'SECUNDARIO', maxHp: 10, dexterity: 10, movement: null, worldId: null, category: 'NEUTRO' })
  })

  it('do NPC salvo: cópia independente, com o mundo e sem o que é só da lista', () => {
    const form = npcToForm(RHYS)
    form.secrets[0] = 'outro'
    expect(RHYS.secrets[0]).toBe(' Trabalha para a Ordem ')
    expect(form).toMatchObject({ name: 'Capitão Rhys', occupation: 'Capitão da guarda', maxHp: 18, movement: 8, dexterity: 13, worldId: 2 })
    expect(form).not.toHaveProperty('onBoard')
    expect(form).not.toHaveProperty('imageUrl')
  })

  it('o que vai para o servidor: textos aparados e a ficha coerente com o tipo', () => {
    const payload = npcPayload({ ...npcToForm(RHYS), name: '  Rhys  ', occupation: ' Guarda ', importance: 'SECUNDARIO' })
    expect(payload).toMatchObject({ name: 'Rhys', occupation: 'Guarda', maxHp: 18, worldId: 2, secrets: ['Trabalha para a Ordem'], storyRole: '' })
  })

  it('valida nome, Vitalidade, Movimento, DES, Defesas, Valor de Acerto e notas', () => {
    expect(validateNpcForm({ ...emptyNpcForm(), name: 'Tomé' })).toEqual({})
    const errors = validateNpcForm({
      ...emptyNpcForm(),
      name: '  ',
      maxHp: 0,
      movement: -1,
      dexterity: 1000,
      physicalDefense: 5000,
      supernaturalDefense: -1,
      hitValue: 1.5,
      notes: 'x'.repeat(NPC_LIMITS.notes + 1),
    })
    expect(Object.keys(errors).sort()).toEqual(['dexterity', 'hitValue', 'maxHp', 'movement', 'name', 'notes', 'physicalDefense', 'supernaturalDefense'])
    expect(validateNpcForm({ ...emptyNpcForm(), name: 'x'.repeat(NPC_LIMITS.name + 1) }).name).toContain(`${NPC_LIMITS.name}`)
  })
})

describe('lista de NPCs', () => {
  const list = [RHYS, { ...RHYS, id: 4, name: 'Dona Mara', occupation: 'Taverneira', importance: 'SECUNDARIO' as const, location: 'Taverna do Corvo', notes: '', category: 'ALIADO' as const }]

  it('filtra e conta por tipo', () => {
    expect(filterByImportance(list, 'ALL')).toHaveLength(2)
    expect(filterByImportance(list, 'SECUNDARIO').map((n) => n.name)).toEqual(['Dona Mara'])
    expect(countByImportance(list)).toEqual({ ALL: 2, IMPORTANTE: 1, SECUNDARIO: 1 })
  })

  it('busca por nome, ocupação ou lugar, sem acento nem maiúscula', () => {
    expect(searchNpcs(list, 'capitao').map((n) => n.name)).toEqual(['Capitão Rhys'])
    expect(searchNpcs(list, 'TAVERNA').map((n) => n.name)).toEqual(['Dona Mara'])
    expect(searchNpcs(list, '  ')).toHaveLength(2)
  })

  it('busca também pela categoria: "vilão" acha os vilões', () => {
    expect(searchNpcs(list, 'vilao').map((n) => n.name)).toEqual(['Capitão Rhys'])
    expect(searchNpcs(list, 'Aliado').map((n) => n.name)).toEqual(['Dona Mara'])
  })

  it('linha de baixo: ocupação e tipo', () => {
    expect(npcSubtitle(RHYS)).toBe('Capitão da guarda · Importante')
    expect(npcSubtitle({ occupation: '', importance: 'SECUNDARIO' })).toBe('Secundário')
  })
})

describe('sistema do NPC', () => {
  const HORROR: NpcSystem = { id: 7, key: null, name: 'Horror', official: false }
  const NPC_FIELDS: SavedSheetField[] = [
    { id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' },
    { id: 'fol', label: 'Fôlego', type: 'RECURSO' },
  ]
  const shade: Npc = { ...RHYS, id: 9, name: 'Sombra', occupation: '', system: HORROR, systemSheet: { agi: 15 } }

  it('só o RPG Maker (ou nenhum sistema escolhido) usa a ficha de NPC do PDF', () => {
    expect(usesPdfSheet(RHYS.system)).toBe(true)
    expect(usesPdfSheet(null)).toBe(true)
    expect(usesPdfSheet(HORROR)).toBe(false)
  })

  it('formulário: o NPC novo deixa o sistema para o servidor; o salvo traz o dele e os valores', () => {
    expect(emptyNpcForm()).toMatchObject({ systemId: null, systemSheet: {} })
    const form = npcToForm(shade)
    expect(form).toMatchObject({ systemId: 7, systemSheet: { agi: 15 } })
    ;(form.systemSheet as Record<string, number>).agi = 3
    expect(shade.systemSheet).toEqual({ agi: 15 })
  })

  it('o que vai para o servidor: o sistema (se escolhido) e só os valores da ficha de NPC dele', () => {
    expect(npcPayload({ ...emptyNpcForm(), name: 'Tomé' })).not.toHaveProperty('systemId')
    expect(npcPayload({ ...emptyNpcForm(), name: 'Tomé' })).not.toHaveProperty('systemSheet')
    const payload = npcPayload({ ...npcToForm(shade), systemSheet: { agi: 15.7, fol: { current: 9, max: 5 }, sumiu: 1 } }, NPC_FIELDS)
    expect(payload).toMatchObject({ systemId: 7, systemSheet: { agi: 15, fol: { current: 5, max: 5 } } })
  })

  it('campo de iniciativa: DES no RPG Maker; o Atributo do sistema; some quando a ficha de NPC já o tem ou o sistema rola 1d20', () => {
    const system = { official: false, sheetFields: [{ id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' as const }], baseParts: [], initiativeField: 'agi' }
    expect(npcInitiativeInput(null)).toEqual({ label: 'DES', hint: 'Teste de iniciativa' })
    expect(npcInitiativeInput({ ...system, official: true, sheetFields: [], initiativeField: null })).toEqual({ label: 'DES', hint: 'Teste de iniciativa' })
    expect(npcInitiativeInput(system)).toEqual({ label: 'Agilidade', hint: 'Teste de iniciativa' })
    expect(npcInitiativeInput({ ...system, npcFields: NPC_FIELDS })).toBeNull()
    // Sem atributo de iniciativa: a DES da ficha base, ou ninguém usa (1d20)
    expect(npcInitiativeInput({ ...system, initiativeField: null, baseParts: ['ATRIBUTOS'] })).toEqual({ label: 'DES', hint: 'Teste de iniciativa' })
    expect(npcInitiativeInput({ ...system, initiativeField: null })).toBeNull()
  })

  it('lista: o tipo é só da ficha do RPG Maker; filtro por sistema quando há mais de um', () => {
    const list = [RHYS, shade]
    expect(filterByImportance(list, 'IMPORTANTE').map((n) => n.name)).toEqual(['Capitão Rhys'])
    expect(filterByImportance(list, 'SECUNDARIO')).toEqual([])
    expect(countByImportance(list)).toEqual({ ALL: 2, IMPORTANTE: 1, SECUNDARIO: 0 })

    expect(npcSystemFilterOptions([RHYS])).toEqual([])
    expect(npcSystemFilterOptions([shade, RHYS])).toEqual([
      { value: 0, label: 'Todos os sistemas' },
      { value: 1, label: 'RPG Maker' },
      { value: 7, label: 'Horror' },
    ])
    expect(list.filter((n) => matchesNpcSystem(n, 7)).map((n) => n.name)).toEqual(['Sombra'])
    expect(list.filter((n) => matchesNpcSystem(n, 0))).toHaveLength(2)
  })

  it('linha de baixo: fora do RPG Maker, o nome do sistema no lugar do tipo', () => {
    expect(npcSubtitle({ ...shade, occupation: 'Espírito' })).toBe('Espírito · Horror')
  })
})

describe('categoria do NPC', () => {
  it('o formulário leva a categoria e ela vai para o servidor', () => {
    const form = npcToForm(RHYS)
    expect(form.category).toBe('VILAO')
    expect(npcPayload({ ...form, category: 'ALIADO' }).category).toBe('ALIADO')
  })

  it('sem categoria (ou uma desconhecida), vale Neutro', () => {
    expect(npcCategory({})).toBe('NEUTRO')
    expect(npcCategory({ category: 'HEROI' })).toBe('NEUTRO')
    expect(npcCategory({ category: 'VILAO' })).toBe('VILAO')
  })

  it('cada categoria tem nome e a sua cor: Vilão vermelho, Aliado azul, Neutro âmbar', () => {
    expect(Object.values(CATEGORY_INFO).map((c) => c.label)).toEqual(['Vilão', 'Aliado', 'Neutro'])
    expect([CATEGORY_INFO.VILAO.bar, CATEGORY_INFO.ALIADO.bar, CATEGORY_INFO.NEUTRO.bar]).toEqual(['bg-npc-villain', 'bg-npc-ally', 'bg-npc-neutral'])
  })
})
