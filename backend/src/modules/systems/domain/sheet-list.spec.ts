import { listRollFormula, listRollsError } from './sheet-formula'
import { listRollCell, normalizeSheetFields, normalizeSheetValues, readSheetFields, readSheetValues, type SheetField, type SheetValues } from './sheet-template'

const ARMAS: SheetField = {
  id: 'armas',
  label: 'Armas',
  type: 'LISTA',
  columns: [
    { id: 'k1', label: 'Nome', type: 'TEXTO' },
    { id: 'k2', label: 'Dano', type: 'ROLAGEM' },
    { id: 'k3', label: 'Alcance', type: 'NUMERO' },
  ],
}
const FIELDS: SheetField[] = [{ id: 'for', label: 'Força (FOR)', type: 'ATRIBUTO' }, { id: 'nota', label: 'Nota', type: 'TEXTO' }, ARMAS]

describe('Lista: as colunas', () => {
  it('de 1 a 6 colunas, com nome e tipo (Texto, Número ou Rolagem); ids novos k1, k2…', () => {
    const result = normalizeSheetFields([
      {
        label: 'Armas',
        type: 'LISTA',
        columns: [
          { label: ' Nome ', type: 'TEXTO' },
          { id: 'dano', label: 'Dano', type: 'ROLAGEM' },
          { id: 'dano', label: 'Alcance', type: 'NUMERO' },
        ],
      },
    ])
    expect(result.ok && result.value[0]!.columns).toEqual([
      { id: 'k1', label: 'Nome', type: 'TEXTO' },
      { id: 'dano', label: 'Dano', type: 'ROLAGEM' },
      { id: 'k2', label: 'Alcance', type: 'NUMERO' },
    ])
    const error = (columns: unknown) => normalizeSheetFields([{ label: 'Armas', type: 'LISTA', columns }])
    expect(error(undefined)).toEqual({ ok: false, error: 'Armas: crie pelo menos uma coluna' })
    expect(error([])).toEqual({ ok: false, error: 'Armas: crie pelo menos uma coluna' })
    expect(error(Array.from({ length: 7 }, (_, i) => ({ label: `C${i}`, type: 'TEXTO' })))).toEqual({ ok: false, error: 'Armas: até 6 colunas' })
    expect(error([{ label: ' ', type: 'TEXTO' }])).toEqual({ ok: false, error: 'Armas: dê um nome para cada coluna' })
    expect(error([{ label: 'X'.repeat(31), type: 'TEXTO' }])).toEqual({ ok: false, error: 'Armas: nomes de coluna com até 30 caracteres' })
    expect(error([{ label: 'Peso', type: 'MARCAS' }])).toEqual({ ok: false, error: 'Armas: escolha o tipo de cada coluna' })
    expect(readSheetFields([{ id: 'l', label: 'L', type: 'LISTA', columns: [{ id: 'a', label: 'A', type: 'OUTRO' }, 'x'] }])).toEqual([
      { id: 'l', label: 'L', type: 'LISTA', columns: [] },
    ])
  })
})

describe('Lista: as linhas da ficha', () => {
  it('confere cada célula pelo tipo da coluna; linhas vazias e colunas desconhecidas saem', () => {
    expect(
      normalizeSheetValues(FIELDS, {
        armas: [
          { k1: ' Espada ', k2: '1d8 + {FOR}', k3: 1.7, extra: 'x' },
          { k1: '', k3: null },
          { k3: 99999 },
        ],
      }),
    ).toEqual({ ok: true, value: { armas: [{ k1: 'Espada', k2: '1d8 + {FOR}', k3: 1 }, { k3: 9999 }] } })
    expect(normalizeSheetValues(FIELDS, { armas: 'Espada' })).toEqual({ ok: false, error: 'Armas: lista inválida' })
    expect(normalizeSheetValues(FIELDS, { armas: [{ k3: 'longe' }] })).toEqual({ ok: false, error: 'Armas: digite um número em Alcance' })
    expect(normalizeSheetValues(FIELDS, { armas: [{ k1: 3 }] })).toEqual({ ok: false, error: 'Armas: digite um texto em Nome' })
    expect(normalizeSheetValues(FIELDS, { armas: [{ k1: 'x'.repeat(101) }] })).toEqual({ ok: false, error: 'Armas: textos com até 100 caracteres' })
    expect(normalizeSheetValues(FIELDS, { armas: Array.from({ length: 31 }, () => ({ k1: 'a' })) })).toEqual({ ok: false, error: 'Armas: até 30 linhas' })
  })

  it('o guardado é lido sem erro: o que não serve some', () => {
    expect(readSheetValues(FIELDS, { armas: [{ k1: 'Arco', k3: 'longe', velha: 1 }, 'lixo', {}] })).toEqual({ armas: [{ k1: 'Arco' }] })
    expect(readSheetValues(FIELDS, { armas: 'x' })).toEqual({})
  })
})

describe('Lista: a rolagem de cada linha', () => {
  const values: SheetValues = { for: 3, armas: [{ k1: 'Espada', k2: '1d8 + {FOR}' }, { k2: '2d6' }, { k1: 'Escudo' }] }

  it('acha a célula Rolagem da linha, com o nome da linha e da coluna para o chat', () => {
    expect(listRollCell(ARMAS, values, 0, 'k2')).toEqual({ formula: '1d8 + {FOR}', label: 'Espada · Dano' })
    expect(listRollCell(ARMAS, values, 1, 'k2')).toEqual({ formula: '2d6', label: 'Armas 2 · Dano' })
    expect(listRollCell(ARMAS, values, 2, 'k2')).toBeNull() // sem dados
    expect(listRollCell(ARMAS, values, 0, 'k1')).toBeNull() // coluna Texto
    expect(listRollCell(ARMAS, values, 9, 'k2')).toBeNull()
    expect(listRollCell(ARMAS, values, undefined, 'k2')).toBeNull()
  })

  it('troca os campos pelos valores', () => {
    expect(listRollFormula('1d8 + {FOR}', FIELDS, values)).toBe('1d8+3')
    expect(listRollFormula('1d4 + {POD}', [], {}, { power: 14 })).toBe('1d4+14')
  })

  it('ao salvar a ficha, confere os dados e os campos de cada linha', () => {
    const scope = { baseAttributes: false }
    expect(listRollsError(FIELDS, values, scope)).toBeNull()
    expect(listRollsError(FIELDS, { armas: [{ k2: 'muito' }] }, scope)).toBe('Armas (linha 1, Dano): use dados, números e {campos} somados, como 1d20 + {FOR}')
    expect(listRollsError(FIELDS, { armas: [{ k1: 'A' }, { k2: '1d8 + {Sorte}' }] }, scope)).toBe('Armas (linha 2, Dano): não achei o campo {Sorte}')
    expect(listRollsError(FIELDS, { armas: [{ k2: '1d8 + {Nota}' }] }, scope)).toBe('Armas (linha 1, Dano): {Nota} não tem número')
    expect(listRollsError(FIELDS, { armas: [{ k2: '1d8 + {POD}' }] }, scope)).toBe('Armas (linha 1, Dano): não achei o campo {POD}')
    expect(listRollsError(FIELDS, { armas: [{ k2: '1d8 + {POD}' }] }, { baseAttributes: true })).toBeNull()
    expect(listRollsError(FIELDS, { armas: [{ k2: '500d6' }] }, scope)).toBe('Armas (linha 1, Dano): Role de 1 a 50 dados de cada vez')
  })
})
