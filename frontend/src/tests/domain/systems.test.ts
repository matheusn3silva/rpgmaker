import { describe, expect, it } from 'vitest'
import {
  charactersOfSystem,
  systemFilterOptions,
  emptySystemForm,
  groupSystems,
  officialSystemId,
  SYSTEM_LIMITS,
  systemBadge,
  systemOptions,
  systemPayload,
  systemToForm,
  validateSystemForm,
} from '@/domain/systems'
import type { SystemDetail, SystemSummary } from '@/types/system.types'

const base: SystemSummary = {
  id: 1,
  key: null,
  name: 'X',
  description: '',
  testRule: 'D20_TABELA',
  isPublic: false,
  official: false,
  builtIn: false,
  isMine: false,
  ownerName: null,
  tableCount: null,
}
const official = { ...base, id: 1, key: 'RPGMAKER', name: 'RPG Maker', official: true, builtIn: true, isPublic: true }
const ready = { ...base, id: 4, key: 'DND5E', name: 'D&D', builtIn: true, isPublic: true }
const mine = { ...base, id: 2, name: 'Zumbis', isMine: true, tableCount: 0 }
const community = { ...base, id: 3, name: 'Aberto', isPublic: true, ownerName: 'Bia' }

describe('grupos e selos', () => {
  it('separa oficial, prontos, meus e da comunidade', () => {
    const groups = groupSystems([official, ready, mine, community])
    expect(groups.official).toEqual([official])
    expect(groups.ready).toEqual([ready])
    expect(groups.mine).toEqual([mine])
    expect(groups.community).toEqual([community])
  })

  it('selo do card', () => {
    expect(systemBadge(official)).toBe('Oficial')
    expect(systemBadge(ready)).toBe('Pronto')
    expect(systemBadge(mine)).toBe('Privado')
    expect(systemBadge({ ...mine, isPublic: true })).toBe('Público')
    expect(systemBadge(community)).toBe('de Bia')
    expect(systemBadge({ ...community, ownerName: null })).toBe('Da comunidade')
  })
})

describe('systemOptions', () => {
  it('rótulos por grupo', () => {
    expect(systemOptions([official, ready, mine, community])).toEqual([
      { value: 1, label: 'RPG Maker (oficial)' },
      { value: 4, label: 'D&D' },
      { value: 2, label: 'Zumbis' },
      { value: 3, label: 'Aberto — de Bia' },
    ])
  })

  it('mantém o sistema atual da mesa mesmo fora da lista', () => {
    const options = systemOptions([official], { id: 9, name: 'Privado do Mestre' })
    expect(options[0]).toEqual({ value: 9, label: 'Privado do Mestre' })
    expect(systemOptions([official], { id: 1, name: 'RPG Maker' })).toHaveLength(1)
  })

  it('id do oficial', () => {
    expect(officialSystemId([mine, official])).toBe(1)
    expect(officialSystemId([mine])).toBeNull()
  })
})

describe('formulário', () => {
  it('começa vazio com a regra do RPG Maker', () => {
    expect(emptySystemForm()).toMatchObject({ name: '', testRule: 'D20_TABELA', quickRolls: [], isPublic: false })
  })

  it('carrega de um sistema (cópia das rolagens) e cai na regra padrão se vier desconhecida', () => {
    const detail: SystemDetail = {
      ...mine,
      rules: 'R',
      quickRolls: [{ name: 'A', formula: '1d6' }],
      sheetFields: [{ id: 'san', label: 'Sanidade', type: 'RECURSO' }],
      baseParts: ['PERICIAS'],
      lifeField: 'san',
      initiativeField: 'agi',
      canEdit: true,
      canUse: true,
    }
    const form = systemToForm(detail)
    expect(form.initiativeField).toBe('agi')
    expect(systemToForm({ ...detail, initiativeField: undefined }).initiativeField).toBeNull()
    expect(form).toMatchObject({ name: 'Zumbis', rules: 'R', quickRolls: [{ name: 'A', formula: '1d6' }] })
    form.quickRolls[0]!.name = 'B'
    expect(detail.quickRolls[0]!.name).toBe('A')
    expect(form.sheetFields).toEqual(detail.sheetFields)
    form.sheetFields[0]!.label = 'Outro'
    expect(detail.sheetFields[0]!.label).toBe('Sanidade')
    expect(form).toMatchObject({ baseParts: ['PERICIAS'], lifeField: 'san' })
    form.baseParts.push('ATRIBUTOS')
    expect(detail.baseParts).toEqual(['PERICIAS'])
    expect(systemToForm({ ...detail, testRule: 'XYZ' as never }).testRule).toBe('D20_TABELA')
  })

  it('valida nome, tamanhos e rolagens', () => {
    expect(validateSystemForm(emptySystemForm()).name).toBe('Dê um nome ao sistema')
    const ok = { ...emptySystemForm(), name: 'Meu' }
    expect(validateSystemForm(ok)).toEqual({})
    expect(validateSystemForm({ ...ok, name: 'x'.repeat(SYSTEM_LIMITS.name + 1) }).name).toBeTruthy()
    expect(validateSystemForm({ ...ok, description: 'x'.repeat(SYSTEM_LIMITS.description + 1) }).description).toBeTruthy()
    expect(validateSystemForm({ ...ok, quickRolls: [{ name: ' ', formula: '1d6' }] }).quickRolls).toBe('Dê um nome para cada rolagem rápida')
    expect(validateSystemForm({ ...ok, quickRolls: [{ name: 'Queda', formula: 'abc' }] }).quickRolls).toMatch(/^Queda:/)
    expect(validateSystemForm({ ...ok, quickRolls: [{ name: 'Ok', formula: '2d20kh1 + 3' }, { name: 'P', formula: '1d%' }] })).toEqual({})
    const many = Array.from({ length: SYSTEM_LIMITS.quickRolls + 1 }, () => ({ name: 'a', formula: '1d6' }))
    expect(validateSystemForm({ ...ok, quickRolls: many }).quickRolls).toBeTruthy()
  })

  it('payload limpo', () => {
    const payload = systemPayload({
      ...emptySystemForm(),
      name: '  Meu  ',
      description: ' d ',
      quickRolls: [{ name: ' Queda ', formula: '1d6 + 1' }, { name: '', formula: '' }],
    })
    expect(payload).toMatchObject({ name: 'Meu', description: 'd', quickRolls: [{ name: 'Queda', formula: '1d6+1' }] })
    // O sistema novo usa a ficha base sem o Arquétipo (Ashen, Shard e Lumen são só do RPG Maker)
    expect(payload).toMatchObject({ baseParts: ['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'], lifeField: null })
  })

  it('payload: a Vida na mesa só vai sem os Atributos e se ainda for um Recurso', () => {
    const fields = [{ id: 'pv', label: 'PV', type: 'RECURSO' as const }]
    const form = { ...emptySystemForm(), name: 'd20', sheetFields: fields, lifeField: 'pv' }
    expect(systemPayload({ ...form, baseParts: [] }).lifeField).toBe('pv')
    expect(systemPayload({ ...form, baseParts: ['ATRIBUTOS'] }).lifeField).toBeNull()
    expect(systemPayload({ ...form, baseParts: [], sheetFields: [] }).lifeField).toBeNull()
  })

  it('payload: o atributo da iniciativa só vai se ainda for um Atributo da ficha', () => {
    const fields = [{ id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' as const }]
    const form = { ...emptySystemForm(), name: 'd20', sheetFields: fields, initiativeField: 'agi' }
    expect(emptySystemForm().initiativeField).toBeNull()
    expect(systemPayload(form).initiativeField).toBe('agi')
    expect(systemPayload({ ...form, sheetFields: [] }).initiativeField).toBeNull()
  })
})

describe('fichas por sistema', () => {
  const list = [
    { name: 'Iris', system: { id: 1, key: 'RPGMAKER' } },
    { name: 'Tomé', system: { id: 5, key: null } },
    { name: 'Antiga' }, // sem sistema: conta como do oficial
  ]

  it('a mesa só mostra as fichas do sistema dela', () => {
    expect(charactersOfSystem(list, { id: 1, key: 'RPGMAKER' }).map((c) => c.name)).toEqual(['Iris', 'Antiga'])
    expect(charactersOfSystem(list, { id: 5, key: null }).map((c) => c.name)).toEqual(['Tomé'])
    // Ficha sem sistema é do oficial, não de um pronto
    expect(charactersOfSystem(list, { id: 7, key: 'DND5E' })).toEqual([])
  })

  it('o filtro da lista começa com "Todos os sistemas"', () => {
    const options = systemFilterOptions([{ id: 1, key: 'RPGMAKER', name: 'RPG Maker', official: true, isMine: false } as never])
    expect(options[0]).toEqual({ value: 0, label: 'Todos os sistemas' })
    expect(options[1]).toMatchObject({ value: 1, label: 'RPG Maker (oficial)' })
  })
})
