import { formulasError, normalizeName, parseCalc, resolveRef, sheetNumbers, sheetRollFormula } from './sheet-formula'
import { normalizeSheetFields, normalizeSheetValues, readSheetFields, readSheetValues, type SheetField } from './sheet-template'

const FIELDS: SheetField[] = [
  { id: 'for', label: 'Força (FOR)', type: 'ATRIBUTO' },
  { id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' },
  { id: 'mod', label: 'Mod. Força', type: 'CALCULADO', formula: '({FOR} - 10) / 2' },
  { id: 'def', label: 'Defesa', type: 'CALCULADO', formula: '10 + {agilidade} + {Escudo}' },
  { id: 'esc', label: 'Escudo', type: 'MARCADOR' },
  { id: 'mana', label: 'Mana', type: 'RECURSO' },
  { id: 'atq', label: 'Ataque', type: 'ROLAGEM', formula: '1d20 + {Mod. Força} - 1' },
  { id: 'nota', label: 'Nota', type: 'TEXTO' },
]

describe('campos com fórmula: o que se guarda', () => {
  it('Calculado e Rolagem guardam a fórmula (obrigatória, até 100 caracteres) e nenhum valor', () => {
    const result = normalizeSheetFields([
      { label: 'Mod', type: 'CALCULADO', formula: '  ({FOR}   - 10) / 2 ' },
      { label: 'Ataque', type: 'ROLAGEM', formula: '1d20+{FOR}' },
      { label: 'Força', type: 'ATRIBUTO', formula: 'ignorada' },
    ])
    expect(result.ok && result.value).toEqual([
      { id: 'c1', label: 'Mod', type: 'CALCULADO', formula: '({FOR} - 10) / 2' },
      { id: 'c2', label: 'Ataque', type: 'ROLAGEM', formula: '1d20+{FOR}' },
      { id: 'c3', label: 'Força', type: 'ATRIBUTO' },
    ])
    expect(normalizeSheetFields([{ label: 'Mod', type: 'CALCULADO' }])).toEqual({ ok: false, error: 'Mod: escreva a fórmula' })
    expect(normalizeSheetFields([{ label: 'Mod', type: 'CALCULADO', formula: '1+'.repeat(60) }])).toEqual({
      ok: false,
      error: 'Mod: fórmula com até 100 caracteres',
    })
    expect(readSheetFields([{ id: 'x', label: 'X', type: 'ROLAGEM' }])).toEqual([{ id: 'x', label: 'X', type: 'ROLAGEM', formula: '' }])
    expect(normalizeSheetValues(FIELDS, { mod: 3, atq: '1d6', for: 14 })).toEqual({ ok: true, value: { for: 14 } })
    expect(readSheetValues(FIELDS, { mod: 3, atq: 2, for: 14 })).toEqual({ for: 14 })
  })
})

describe('referências', () => {
  it('pelo nome ou pela sigla, sem diferença de maiúsculas e acentos; atributos da ficha base só quando valem', () => {
    expect(normalizeName('  Mod.   FÓRÇA ')).toBe('mod. forca')
    expect(resolveRef('for', FIELDS, { baseAttributes: false })).toEqual({ kind: 'field', field: FIELDS[0] })
    expect(resolveRef('AGILIDADE', FIELDS, { baseAttributes: false })).toEqual({ kind: 'field', field: FIELDS[1] })
    expect(resolveRef('POD', FIELDS, { baseAttributes: false })).toBeNull()
    expect(resolveRef('POD', FIELDS, { baseAttributes: true })).toEqual({ kind: 'base', key: 'power' })
    expect(resolveRef('Presença', [], { baseAttributes: true })).toEqual({ kind: 'base', key: 'presence' })
    // O campo da ficha vem antes do atributo da ficha base com a mesma sigla
    expect(resolveRef('FOR', FIELDS, { baseAttributes: true })).toEqual({ kind: 'field', field: FIELDS[0] })
  })
})

describe('a conta do Calculado', () => {
  it('lê números, campos, + − × ÷ e parênteses', () => {
    expect(parseCalc('({FOR} - 10) / 2')).not.toBeNull()
    expect(parseCalc('-{A} × 2 ÷ (1 + 1,5)')).not.toBeNull()
    expect(parseCalc('10 − {A}')).not.toBeNull()
    for (const bad of ['', '1 +', '(1', '1)', '{A', '2 ^ 3', '1 2', 'abc']) expect(parseCalc(bad)).toBeNull()
  })

  it('o resultado arredonda para baixo (como o modificador do D&D); dividir por zero dá 0', () => {
    const numbers = (forca: number) => sheetNumbers(FIELDS, { for: forca })
    expect(numbers(14).mod).toBe(2)
    expect(numbers(9).mod).toBe(-1)
    expect(numbers(10).mod).toBe(0)
    expect(sheetNumbers([{ id: 'x', label: 'X', type: 'CALCULADO', formula: '5 / 0' }], {}).x).toBe(0)
  })

  it('usa o atual do Recurso, o Marcador como 1 ou 0 e outros Calculados', () => {
    const numbers = sheetNumbers(
      [...FIELDS, { id: 'tot', label: 'Total', type: 'CALCULADO', formula: '{Defesa} + {Mana} * 2' }],
      { agi: 3, esc: true, mana: { current: 2, max: 5 } },
    )
    expect(numbers.def).toBe(14)
    expect(numbers.mana).toBe(2)
    expect(numbers.tot).toBe(18)
  })

  it('atributos da ficha base vêm da ficha (sem o valor, 10)', () => {
    const fields: SheetField[] = [{ id: 'm', label: 'Mod POD', type: 'CALCULADO', formula: '({POD} - 10) / 2' }]
    expect(sheetNumbers(fields, {}, { power: 16 }).m).toBe(3)
    expect(sheetNumbers(fields, {}).m).toBe(0)
  })
})

describe('a Rolagem', () => {
  it('troca os campos pelos valores e acerta os sinais', () => {
    expect(sheetRollFormula(FIELDS[6]!, FIELDS, { for: 16 })).toBe('1d20+3-1')
    expect(sheetRollFormula(FIELDS[6]!, FIELDS, { for: 6 })).toBe('1d20-2-1')
    const minus: SheetField = { id: 'r', label: 'R', type: 'ROLAGEM', formula: '2d6 - {Mod. Força}' }
    expect(sheetRollFormula(minus, [...FIELDS, minus], { for: 6 })).toBe('2d6+2')
    expect(sheetRollFormula(FIELDS[0]!, FIELDS, {})).toBeNull()
  })

  it('usa os atributos da ficha base', () => {
    const fields: SheetField[] = [{ id: 'r', label: 'Soco', type: 'ROLAGEM', formula: '1d4 + {FOR}' }]
    expect(sheetRollFormula(fields[0]!, fields, {}, { strength: 12 })).toBe('1d4+12')
  })
})

describe('formulasError (ao salvar o sistema)', () => {
  const scope = { baseAttributes: false }
  const withField = (field: Omit<SheetField, 'id'>) => [...FIELDS, { id: 'novo', ...field }]

  it('aceita as fórmulas certas', () => {
    expect(formulasError(FIELDS, scope)).toBeNull()
  })

  it('a conta e a rolagem precisam estar certas', () => {
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '1 +' }), scope)).toBe(
      'X: a conta não está certa (use números, {campos}, + - * / e parênteses)',
    )
    expect(formulasError(withField({ label: 'X', type: 'ROLAGEM', formula: '1d20 * {FOR}' }), scope)).toBe(
      'X: use dados, números e {campos} somados, como 1d20 + {FOR}',
    )
    expect(formulasError(withField({ label: 'X', type: 'ROLAGEM', formula: '{FOR} + 2' }), scope)).toBe('X: Inclua pelo menos um dado, como 1d20')
    expect(formulasError(withField({ label: 'X', type: 'ROLAGEM', formula: '1d20 + {FOR' }), scope)).toBe(
      'X: use dados, números e {campos} somados, como 1d20 + {FOR}',
    )
  })

  it('cada campo da fórmula tem de existir e ter número', () => {
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '{Sorte} + 1' }), scope)).toBe('X: não achei o campo {Sorte}')
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '{Nota} + 1' }), scope)).toBe('X: {Nota} não tem número')
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '{Ataque}' }), scope)).toBe('X: {Ataque} não tem número')
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '{X} + 1' }), scope)).toBe('X: a fórmula não pode usar o próprio campo')
    // {POD}: só com os Atributos da ficha base
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '{POD}' }), scope)).toBe('X: não achei o campo {POD}')
    expect(formulasError(withField({ label: 'X', type: 'CALCULADO', formula: '{POD}' }), { baseAttributes: true })).toBeNull()
  })

  it('Calculados não podem depender uns dos outros em círculo', () => {
    const fields: SheetField[] = [
      { id: 'a', label: 'A', type: 'CALCULADO', formula: '{B} + 1' },
      { id: 'b', label: 'B', type: 'CALCULADO', formula: '{C} + 1' },
      { id: 'c', label: 'C', type: 'CALCULADO', formula: '{A} + 1' },
    ]
    expect(formulasError(fields, scope)).toBe('A: as fórmulas não podem depender umas das outras em círculo')
    // Mesmo assim, a conta não trava: o círculo vale 0
    expect(sheetNumbers(fields, {}).a).toBe(3)
  })
})
