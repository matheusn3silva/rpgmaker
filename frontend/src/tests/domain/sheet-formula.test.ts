import { describe, expect, it } from 'vitest'
import { formulaNames, formulasError, parseCalc, resolveRef, sheetNumbers, sheetRollFormula } from '@/domain/sheet-formula'
import { displayValue, fieldDetail, sheetContext, sheetFieldsError, sheetValuesPayload } from '@/domain/system-sheet'
import { emptySystemForm, systemPayload, validateSystemForm } from '@/domain/systems'
import type { SavedSheetField, SheetField } from '@/types/system.types'

const FIELDS: SavedSheetField[] = [
  { id: 'for', label: 'Força (FOR)', type: 'ATRIBUTO' },
  { id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' },
  { id: 'mod', label: 'Mod. Força', type: 'CALCULADO', formula: '({FOR} - 10) / 2' },
  { id: 'def', label: 'Defesa', type: 'CALCULADO', formula: '10 + {agilidade} + {Escudo}' },
  { id: 'esc', label: 'Escudo', type: 'MARCADOR' },
  { id: 'mana', label: 'Mana', type: 'RECURSO' },
  { id: 'atq', label: 'Ataque', type: 'ROLAGEM', formula: '1d20 + {Mod. Força} - 1' },
  { id: 'nota', label: 'Nota', type: 'TEXTO' },
]

describe('sheet-formula (espelho do servidor)', () => {
  it('referências pelo nome ou pela sigla; atributos da ficha base só quando valem', () => {
    expect(resolveRef('for', FIELDS, { baseAttributes: false })).toEqual({ kind: 'field', field: FIELDS[0] })
    expect(resolveRef('POD', FIELDS, { baseAttributes: false })).toBeNull()
    expect(resolveRef('Poder', FIELDS, { baseAttributes: true })).toEqual({ kind: 'base', key: 'power' })
  })

  it('a conta: números, campos, + − × ÷ e parênteses; arredonda para baixo', () => {
    expect(parseCalc('-{A} × 2 ÷ (1 + 1,5)')).not.toBeNull()
    for (const bad of ['', '1 +', '(1', '2 ^ 3', '1 2']) expect(parseCalc(bad)).toBeNull()
    expect(sheetNumbers(FIELDS, { for: 9 }).mod).toBe(-1)
    expect(sheetNumbers(FIELDS, { agi: 3, esc: true, mana: { current: 2, max: 5 } })).toMatchObject({ def: 14, mana: 2 })
    expect(sheetNumbers([{ id: 'm', label: 'M', type: 'CALCULADO', formula: '{POD} / 2' }], {}, { power: 16 }).m).toBe(8)
  })

  it('a Rolagem troca os campos pelos valores e acerta os sinais', () => {
    expect(sheetRollFormula(FIELDS[6]!, FIELDS, { for: 16 })).toBe('1d20+3-1')
    expect(sheetRollFormula(FIELDS[6]!, FIELDS, { for: 6 })).toBe('1d20-2-1')
    expect(sheetRollFormula(FIELDS[0]!, FIELDS, {})).toBeNull()
  })

  it('formulasError: mensagens iguais às do servidor', () => {
    const scope = { baseAttributes: false }
    const withField = (field: SheetField) => [...FIELDS, field]
    expect(formulasError(FIELDS, scope)).toBeNull()
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '1 +' }), scope)).toBe(
      'X: a conta não está certa (use números, {campos}, + - * / e parênteses)',
    )
    expect(formulasError(withField({ label: 'X', type: 'ROLAGEM', formula: '1d20 * 2' }), scope)).toBe(
      'X: use dados, números e {campos} somados, como 1d20 + {FOR}',
    )
    expect(formulasError(withField({ label: 'X', type: 'ROLAGEM', formula: '{FOR} + 2' }), scope)).toBe('X: Inclua pelo menos um dado, como 1d20')
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '{Sorte}' }), scope)).toBe('X: não achei o campo {Sorte}')
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '{Nota}' }), scope)).toBe('X: {Nota} não tem número')
    // Campo novo, ainda sem id: a fórmula não pode usar ele mesmo
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '{X}' }), scope)).toBe('X: a fórmula não pode usar o próprio campo')
    expect(
      formulasError(
        [
          { label: 'A', type: 'CALCULADO', formula: '{B}' },
          { label: 'B', type: 'CALCULADO', formula: '{A}' },
        ],
        scope,
      ),
    ).toBe('A: as fórmulas não podem depender umas das outras em círculo')
  })

  it('formulaNames: a dica do editor, pelas siglas, sem o próprio campo', () => {
    expect(formulaNames(FIELDS, { baseAttributes: false }, FIELDS[2])).toEqual(['FOR', 'Agilidade', 'Defesa', 'Escudo', 'Mana'])
    expect(formulaNames([], { baseAttributes: true })).toEqual(['FOR', 'DES', 'CON', 'INT', 'EDU', 'PRE', 'TAM', 'POD'])
  })
})

describe('Calculado e Rolagem na ficha', () => {
  it('mostram o resultado e os dados prontos; não guardam valor', () => {
    const context = sheetContext(FIELDS, { for: 16, agi: 2 })
    expect(displayValue(FIELDS[2]!, {}, context)).toBe('3')
    expect(displayValue(FIELDS[3]!, {}, context)).toBe('12')
    expect(displayValue(FIELDS[6]!, {}, context)).toBe('1d20+3-1')
    expect(fieldDetail(FIELDS[2]!)).toBe('({FOR} - 10) / 2')
    expect(sheetValuesPayload(FIELDS, { mod: 4, atq: 2, for: 12 })).toEqual({ for: 12 })
  })

  it('a validação do sistema confere as fórmulas ({FOR} da ficha base só com os Atributos)', () => {
    const fields: SheetField[] = [{ id: 'c1', label: 'Soco', type: 'ROLAGEM', formula: '1d4 + {FOR}' }]
    expect(sheetFieldsError([{ label: 'X', type: 'CALCULADO', formula: ' ' }])).toBe('X: escreva a fórmula')
    expect(sheetFieldsError(fields)).toBe('Soco: não achei o campo {FOR}')
    expect(sheetFieldsError(fields, { baseAttributes: true })).toBeNull()

    const form = { ...emptySystemForm(), name: 'Fantasia', sheetFields: fields }
    expect(validateSystemForm(form).sheetFields).toBeUndefined()
    expect(validateSystemForm({ ...form, baseParts: ['PERICIAS'] }).sheetFields).toBe('Soco: não achei o campo {FOR}')
    expect(validateSystemForm({ ...form, npcFields: fields }).npcFields).toBe('Soco: não achei o campo {FOR}')
    expect(systemPayload({ ...form, sheetFields: [{ ...fields[0]!, formula: '  1d4  +  {FOR} ' }] }).sheetFields).toEqual([
      { id: 'c1', label: 'Soco', type: 'ROLAGEM', formula: '1d4 + {FOR}' },
    ])
  })
})
