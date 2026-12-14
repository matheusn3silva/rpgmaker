import { describe, expect, it } from 'vitest'
import {
  countByImportance,
  emptyNpc,
  emptyNpcForm,
  filterByImportance,
  maxSecrets,
  NPC_LIMITS,
  npcPayload,
  npcSubtitle,
  npcToForm,
  searchNpcs,
  sheetPayload,
  validateNpcForm,
} from '@/domain/npc'
import type { Npc, NpcSheet } from '@/types/npc.types'

const full = (extra: Partial<NpcSheet> = {}): NpcSheet => ({
  ...emptyNpc('IMPORTANTE'),
  location: ' Porto Velho ',
  secrets: [' Trabalha para a Ordem ', '', 'Matou o irmão'],
  storyRole: ' Informante ',
  connections: [{ name: ' Ordem ', nature: 'líder' }, { name: '', nature: 'sem nome' }],
  hooks: [{ character: 'Iris', hook: ' dívida ' }, { character: '', hook: '' }],
  arc: 'Trai o grupo',
  attacks: [{ name: ' Faca ', damage: '1d4', effect: '' }, { name: '', damage: '1d6', effect: '' }],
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
  world: { id: 2, name: 'Vael' },
  onBoard: 1,
}

describe('ficha de NPC', () => {
  it('começa Secundário, com relação desconhecida e sem combate', () => {
    expect(emptyNpc()).toMatchObject({ importance: 'SECUNDARIO', relation: 'DESCONHECIDA', defense: null, attacks: [], secrets: [] })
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

  it('Defesa: vazia fica null; número é arredondado e nunca negativo', () => {
    expect(sheetPayload(full({ defense: null })).defense).toBeNull()
    expect(sheetPayload(full({ defense: 12.6 })).defense).toBe(13)
    expect(sheetPayload(full({ defense: -3 })).defense).toBe(0)
    expect(sheetPayload(full({ defense: Number.NaN })).defense).toBeNull()
  })
})

describe('formulário do NPC', () => {
  it('NPC novo: Secundário, Vida 10, DES 10, Movimento em branco, sem mundo', () => {
    expect(emptyNpcForm()).toMatchObject({ name: '', importance: 'SECUNDARIO', maxHp: 10, dexterity: 10, movement: null, worldId: null })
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

  it('valida nome, Vida, Movimento, DES, Defesa e notas', () => {
    expect(validateNpcForm({ ...emptyNpcForm(), name: 'Tomé' })).toEqual({})
    const errors = validateNpcForm({
      ...emptyNpcForm(),
      name: '  ',
      maxHp: 0,
      movement: -1,
      dexterity: 1000,
      defense: 5000,
      notes: 'x'.repeat(NPC_LIMITS.notes + 1),
    })
    expect(Object.keys(errors).sort()).toEqual(['defense', 'dexterity', 'maxHp', 'movement', 'name', 'notes'])
    expect(validateNpcForm({ ...emptyNpcForm(), name: 'x'.repeat(NPC_LIMITS.name + 1) }).name).toContain(`${NPC_LIMITS.name}`)
  })
})

describe('lista de NPCs', () => {
  const list = [RHYS, { ...RHYS, id: 4, name: 'Dona Mara', occupation: 'Taverneira', importance: 'SECUNDARIO' as const, location: 'Taverna do Corvo', notes: '' }]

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

  it('linha de baixo: ocupação e tipo', () => {
    expect(npcSubtitle(RHYS)).toBe('Capitão da guarda · Importante')
    expect(npcSubtitle({ occupation: '', importance: 'SECUNDARIO' })).toBe('Secundário')
  })
})
