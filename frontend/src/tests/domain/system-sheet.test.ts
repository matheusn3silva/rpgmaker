import { describe, expect, it } from 'vitest'
import {
  displayValue,
  groupSheetFields,
  isRollable,
  moveField,
  resourceValue,
  sheetFieldsError,
  sheetValuesPayload,
  SHEET_LIMITS,
  ALL_BASE_PARTS,
  attributeOptions,
  fieldAttribute,
  fieldAttributeLabel,
  fieldAttributeShort,
  hasPart,
  initiativeAttributeLabel,
  initiativeFieldOptions,
  lifeFieldOptions,
  newFieldId,
  npcFieldsFromSheet,
  partsOf,
  toggleBasePart,
  USER_BASE_PARTS,
  userBaseParts,
  validInitiativeField,
  validLifeField,
} from '@/domain/system-sheet'
import { systemPayload, emptySystemForm, validateSystemForm } from '@/domain/systems'
import type { SavedSheetField } from '@/types/system.types'

const FIELDS: SavedSheetField[] = [
  { id: 'ant', label: 'Antecedente', type: 'TEXTO' },
  { id: 'for', label: 'Força', type: 'ATRIBUTO' },
  { id: 'san', label: 'Sanidade', type: 'RECURSO' },
  { id: 'fur', label: 'Furtividade', type: 'PERICIA' },
]

describe('sheetFieldsError', () => {
  it('aceita a lista vazia e exige nome em cada campo', () => {
    expect(sheetFieldsError([])).toBeNull()
    expect(sheetFieldsError([{ label: '  ', type: 'NUMERO' }])).toBe('Dê um nome para cada campo da ficha')
    expect(sheetFieldsError([{ label: 'x'.repeat(SHEET_LIMITS.label + 1), type: 'NUMERO' }])).toMatch(/até 40/)
  })

  it('entra na validação do formulário do sistema', () => {
    const form = { ...emptySystemForm(), name: 'Horror', sheetFields: [{ label: '', type: 'NUMERO' as const }] }
    expect(validateSystemForm(form).sheetFields).toBe('Dê um nome para cada campo da ficha')
  })
})

describe('ficha de NPC do sistema', () => {
  it('começa com os campos da ficha de personagem, sem o Recurso da Vida, em cópias independentes', () => {
    const copy = npcFieldsFromSheet(FIELDS, 'san')
    expect(copy.map((f) => f.id)).toEqual(['ant', 'for', 'fur'])
    copy[0]!.label = 'Outro'
    expect(FIELDS[0]!.label).toBe('Antecedente')
    expect(npcFieldsFromSheet(FIELDS, null)).toHaveLength(4)
  })

  it('é validada e enviada como a ficha de personagem', () => {
    const form = {
      ...emptySystemForm(),
      name: 'Horror',
      npcFields: [
        { id: 'agi', label: ' Agilidade ', type: 'ATRIBUTO' as const },
        { id: 'fur', label: 'Furtividade', type: 'PERICIA' as const, attribute: 'agi' },
        { id: 'x', label: 'Medo', type: 'PERICIA' as const, attribute: 'sumiu' },
      ],
    }
    expect(validateSystemForm(form)).toEqual({})
    expect(systemPayload(form).npcFields).toEqual([
      { id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' },
      { id: 'fur', label: 'Furtividade', type: 'PERICIA', attribute: 'agi' },
      { id: 'x', label: 'Medo', type: 'PERICIA' },
    ])
    expect(validateSystemForm({ ...form, npcFields: [{ label: ' ', type: 'NUMERO' as const }] }).npcFields).toBe('Dê um nome para cada campo da ficha')
    // A ficha de personagem fica como estava
    expect(systemPayload(form).sheetFields).toEqual([])
  })
})

describe('systemPayload', () => {
  it('manda os campos com o id (quando existe) e o nome sem espaços', () => {
    const form = {
      ...emptySystemForm(),
      name: 'Horror',
      sheetFields: [
        { id: 'for', label: ' Força ', type: 'ATRIBUTO' as const },
        { label: 'Sorte', type: 'NUMERO' as const },
      ],
    }
    expect(systemPayload(form).sheetFields).toEqual([
      { id: 'for', label: 'Força', type: 'ATRIBUTO' },
      { label: 'Sorte', type: 'NUMERO' },
    ])
  })
})

describe('moveField', () => {
  it('troca com o vizinho e não sai da lista', () => {
    expect(moveField(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
    expect(moveField(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b'])
    expect(moveField(['a', 'b'], 0, -1)).toEqual(['a', 'b'])
    expect(moveField(['a', 'b'], 1, 1)).toEqual(['a', 'b'])
  })
})

describe('groupSheetFields', () => {
  it('agrupa na ordem Atributos, Perícias, Recursos, Números, Anotações, sem grupos vazios', () => {
    expect(groupSheetFields(FIELDS).map((g) => [g.info.group, g.fields.map((f) => f.id)])).toEqual([
      ['Atributos', ['for']],
      ['Perícias', ['fur']],
      ['Recursos', ['san']],
      ['Anotações', ['ant']],
    ])
  })
})

describe('valores', () => {
  it('mostra cada tipo do seu jeito', () => {
    const values = { for: 60, san: { current: 3, max: 10 } }
    expect(displayValue(FIELDS[1]!, values)).toBe('60')
    expect(displayValue(FIELDS[2]!, values)).toBe('3/10')
    expect(displayValue(FIELDS[0]!, values)).toBe('—')
    expect(displayValue(FIELDS[3]!, values)).toBe('0')
  })

  it('recurso: atual entre 0 e o máximo; sem valor = 0/0', () => {
    expect(resourceValue({ san: { current: 15, max: 10 } }, 'san')).toEqual({ current: 10, max: 10 })
    expect(resourceValue({}, 'san')).toEqual({ current: 0, max: 0 })
  })

  it('só atributos e perícias rolam', () => {
    expect(FIELDS.filter((f) => isRollable(f.type)).map((f) => f.id)).toEqual(['for', 'fur'])
  })
})

describe('sheetValuesPayload', () => {
  it('limpa os valores: só campos do sistema, faixas respeitadas, vazios fora', () => {
    const payload = sheetValuesPayload(FIELDS, {
      ant: '  Ex-policial ',
      for: 123456,
      san: { current: 80, max: 50 },
      fur: Number.NaN,
      outro: 3,
    })
    expect(payload).toEqual({ ant: 'Ex-policial', for: SHEET_LIMITS.number, san: { current: 50, max: 50 } })
    expect(sheetValuesPayload(FIELDS, { ant: '   ', for: '' as unknown as number })).toEqual({})
  })
})

describe('partes da ficha base', () => {
  it('ficha sem a informação (antiga) usa a ficha completa', () => {
    expect(partsOf(undefined)).toEqual(ALL_BASE_PARTS)
    expect(partsOf({ baseParts: ['PERICIAS'] })).toEqual(['PERICIAS'])
    expect(hasPart(partsOf(null), 'HABILIDADES')).toBe(true)
  })

  it('ligar leva as dependências; desligar derruba quem depende', () => {
    // As Habilidades não dependem mais do Arquétipo: a ficha de outro sistema tem as suas e as da classe
    expect(toggleBasePart([], 'HABILIDADES', true)).toEqual(['HABILIDADES'])
    expect(toggleBasePart([], 'ARQUETIPO', true)).toEqual(['ARQUETIPO', 'ATRIBUTOS'])
    expect(toggleBasePart(ALL_BASE_PARTS, 'ATRIBUTOS', false)).toEqual(['PERICIAS', 'HABILIDADES'])
    expect(toggleBasePart(ALL_BASE_PARTS, 'ARQUETIPO', false)).toEqual(['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'])
    expect(toggleBasePart(['PERICIAS'], 'ATRIBUTOS', true)).toEqual(['ATRIBUTOS', 'PERICIAS'])
  })

  it('o Arquétipo é só do RPG Maker: os sistemas dos usuários não o têm', () => {
    expect(USER_BASE_PARTS.map((p) => p.part)).toEqual(['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'])
    expect(userBaseParts()).toEqual(['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'])
    expect(userBaseParts(ALL_BASE_PARTS)).toEqual(['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'])
    expect(userBaseParts(['ARQUETIPO', 'ATRIBUTOS'])).toEqual(['ATRIBUTOS'])
  })

  it('Vida na mesa: só Recursos com nome, e só sem os Atributos', () => {
    expect(lifeFieldOptions(FIELDS)).toEqual([{ id: 'san', label: 'Sanidade' }])
    expect(validLifeField(FIELDS, [], 'san')).toBe('san')
    expect(validLifeField(FIELDS, [], 'for')).toBeNull()
    expect(validLifeField(FIELDS, ['ATRIBUTOS'], 'san')).toBeNull()
    expect(validLifeField(FIELDS, [], null)).toBeNull()
  })

  it('Iniciativa na mesa: um Atributo do sistema; sem escolha, a DES (com os Atributos) ou 1d20', () => {
    expect(initiativeFieldOptions(FIELDS)).toEqual([{ id: 'for', label: 'Força' }])
    expect(validInitiativeField(FIELDS, 'for')).toBe('for')
    expect(validInitiativeField(FIELDS, 'san')).toBeNull()
    expect(validInitiativeField(FIELDS, null)).toBeNull()
    expect(initiativeAttributeLabel(FIELDS, [], 'for')).toBe('Força')
    expect(initiativeAttributeLabel(FIELDS, ['ATRIBUTOS'], null)).toBe('DES')
    expect(initiativeAttributeLabel(FIELDS, ['ATRIBUTOS'], 'sumiu')).toBe('DES')
    expect(initiativeAttributeLabel(FIELDS, ['PERICIAS'], null)).toBeNull()
  })

  it('id de campo novo não repete os existentes', () => {
    expect(newFieldId([])).toBe('c1')
    expect(newFieldId(['c2', undefined])).toBe('c3')
    expect(newFieldId(['c3', 'c4', 'x'])).toBe('c5')
  })
})

describe('atributo da perícia', () => {
  const fields: SavedSheetField[] = [
    { id: 'des', label: 'Destreza', type: 'ATRIBUTO' },
    { id: 'furt', label: 'Furtividade', type: 'PERICIA', attribute: 'des' },
    { id: 'atl', label: 'Atletismo', type: 'PERICIA', attribute: 'sumiu' },
    { id: 'san', label: 'Sanidade', type: 'RECURSO', attribute: 'des' },
  ]

  it('opções = os atributos da lista', () => {
    expect(attributeOptions(fields)).toEqual([{ id: 'des', label: 'Destreza' }])
  })

  it('só vale em perícia e apontando para um atributo', () => {
    expect(fieldAttribute(fields, fields[1]!)).toBe('des')
    expect(fieldAttribute(fields, fields[2]!)).toBeUndefined()
    expect(fieldAttribute(fields, fields[3]!)).toBeUndefined()
    expect(fieldAttributeLabel(fields, fields[1]!)).toBe('Destreza')
    expect(fieldAttributeLabel(fields, fields[2]!)).toBeNull()
    expect(fieldAttributeShort(fields, fields[1]!)).toBe('DES')
    expect(fieldAttributeShort(fields, fields[2]!)).toBeNull()
    const coc: SavedSheetField[] = [
      { id: 'for', label: 'Força (FOR)', type: 'ATRIBUTO' },
      { id: 'a', label: 'Atletismo', type: 'PERICIA', attribute: 'for' },
    ]
    expect(fieldAttributeShort(coc, coc[1]!)).toBe('FOR')
  })

  it('o payload do sistema leva a ligação só quando ela vale', () => {
    const payload = systemPayload({ ...emptySystemForm(), name: 'X', sheetFields: fields })
    expect(payload.sheetFields.map((f) => f.attribute)).toEqual([undefined, 'des', undefined, undefined])
  })
})
