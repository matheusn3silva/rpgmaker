import {
  BASE_PARTS,
  initiativeSource,
  normalizeBaseParts,
  normalizeInitiativeField,
  normalizeLifeField,
  readBaseParts,
  readInitiativeField,
  readLifeField,
  sheetMaxLife,
  userBaseParts,
} from './base-parts'
import type { SheetField } from './sheet-template'

const fields: SheetField[] = [
  { id: 'pv', label: 'Pontos de Vida', type: 'RECURSO' },
  { id: 'for', label: 'Força', type: 'ATRIBUTO' },
]

describe('partes da ficha base por sistema', () => {
  it('aceita qualquer combinação que respeite as dependências, na ordem da ficha', () => {
    expect(normalizeBaseParts(['PERICIAS', 'ATRIBUTOS'])).toEqual({ ok: true, value: ['ATRIBUTOS', 'PERICIAS'] })
    expect(normalizeBaseParts([])).toEqual({ ok: true, value: [] })
    expect(normalizeBaseParts(['HABILIDADES', 'ATRIBUTOS', 'ATRIBUTOS'])).toEqual({ ok: true, value: ['ATRIBUTOS', 'HABILIDADES'] })
    // As Habilidades não dependem mais do Arquétipo
    expect(normalizeBaseParts(['HABILIDADES'])).toEqual({ ok: true, value: ['HABILIDADES'] })
  })

  it('o Arquétipo é só do RPG Maker; parte desconhecida é recusada', () => {
    expect(normalizeBaseParts(['ARQUETIPO', 'ATRIBUTOS'])).toMatchObject({ ok: false, error: expect.stringContaining('só do RPG Maker') })
    expect(normalizeBaseParts(['MAGIA'])).toEqual({ ok: false, error: 'Parte da ficha inválida' })
  })

  it('sistema de usuário: padrão sem o Arquétipo; a cópia do RPG Maker perde o Arquétipo', () => {
    expect(userBaseParts()).toEqual(['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'])
    expect(userBaseParts([...BASE_PARTS])).toEqual(['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'])
    expect(userBaseParts(['PERICIAS'])).toEqual(['PERICIAS'])
    expect(userBaseParts(null)).toEqual(['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'])
  })

  it('valor fora do formato no banco = ficha completa do RPG Maker', () => {
    expect(readBaseParts(null)).toEqual([...BASE_PARTS])
    expect(readBaseParts(['PERICIAS', 'X'])).toEqual(['PERICIAS'])
    expect(readBaseParts([])).toEqual([])
  })

  it('Vida na mesa: só um Recurso, e só sem os Atributos', () => {
    expect(normalizeLifeField(fields, [], 'pv')).toEqual({ ok: true, value: 'pv' })
    expect(normalizeLifeField(fields, [], 'for')).toEqual({ ok: false, error: 'A Vida na mesa precisa ser um campo do tipo Recurso' })
    expect(normalizeLifeField(fields, [], 'sumiu').ok).toBe(false)
    expect(normalizeLifeField(fields, ['ATRIBUTOS'], 'pv')).toEqual({ ok: true, value: null })
    expect(normalizeLifeField(fields, [], null)).toEqual({ ok: true, value: null })
    // Guardado no banco: campo removido vira "sem Vida" em vez de erro
    expect(readLifeField(fields, [], 'sumiu')).toBeNull()
    expect(readLifeField(fields, [], 'pv')).toBe('pv')
  })

  it('Vida máxima da peça: dos Atributos, do Recurso escolhido ou nenhuma', () => {
    const values = { pv: { current: 3, max: 12 } }
    expect(sheetMaxLife(['ATRIBUTOS'], 11, 'pv', values)).toBe(11)
    expect(sheetMaxLife([], 11, 'pv', values)).toBe(12)
    expect(sheetMaxLife([], 11, null, values)).toBe(0)
    expect(sheetMaxLife([], 11, 'pv', {})).toBe(0)
  })
})

describe('atributo da iniciativa', () => {
  const sheet: SheetField[] = [...fields, { id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' }]

  it('precisa ser um campo Atributo do sistema; vazio = nenhum', () => {
    expect(normalizeInitiativeField(sheet, 'agi')).toEqual({ ok: true, value: 'agi' })
    expect(normalizeInitiativeField(sheet, null)).toEqual({ ok: true, value: null })
    expect(normalizeInitiativeField(sheet, '')).toEqual({ ok: true, value: null })
    expect(normalizeInitiativeField(sheet, 'pv')).toEqual({ ok: false, error: 'A iniciativa precisa ser um campo do tipo Atributo' })
    expect(normalizeInitiativeField(sheet, 'xx').ok).toBe(false)
  })

  it('guardado: cai sozinho se o campo sumiu ou mudou de tipo', () => {
    expect(readInitiativeField(sheet, 'agi')).toBe('agi')
    expect(readInitiativeField(fields, 'agi')).toBeNull()
    expect(readInitiativeField(sheet, 7)).toBeNull()
  })

  it('de onde vem: o Atributo escolhido; senão a DES (com os Atributos); senão nada (1d20)', () => {
    expect(initiativeSource(sheet, [], 'agi')).toEqual({ kind: 'CAMPO', id: 'agi', label: 'Agilidade' })
    expect(initiativeSource(sheet, ['ATRIBUTOS'], 'agi')).toEqual({ kind: 'CAMPO', id: 'agi', label: 'Agilidade' })
    expect(initiativeSource(sheet, ['ATRIBUTOS'], null)).toEqual({ kind: 'DES' })
    expect(initiativeSource(sheet, [...BASE_PARTS], 'sumiu')).toEqual({ kind: 'DES' })
    expect(initiativeSource(sheet, ['PERICIAS'], null)).toBeNull()
  })
})
