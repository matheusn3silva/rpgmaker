import { describe, expect, it } from 'vitest'
import {
  displayValue,
  fieldDetail,
  listCellText,
  listRowTitle,
  listRows,
  newColumnId,
  previewFields,
  sheetContext,
  sheetFieldsError,
  sheetValuesPayload,
} from '@/domain/system-sheet'
import { emptySystemForm, systemPayload } from '@/domain/systems'
import type { SavedSheetField, SheetValues } from '@/types/system.types'

const ARMAS: SavedSheetField = {
  id: 'armas',
  label: 'Armas',
  type: 'LISTA',
  columns: [
    { id: 'k1', label: 'Nome', type: 'TEXTO' },
    { id: 'k2', label: 'Dano', type: 'ROLAGEM' },
    { id: 'k3', label: 'Alcance', type: 'NUMERO' },
  ],
}
const FIELDS: SavedSheetField[] = [{ id: 'for', label: 'Força (FOR)', type: 'ATRIBUTO' }, ARMAS]

describe('Lista', () => {
  it('validação das colunas (mensagens iguais às do servidor)', () => {
    expect(sheetFieldsError([{ label: 'Magias', type: 'LISTA' }])).toBe('Magias: crie pelo menos uma coluna')
    expect(sheetFieldsError([{ label: 'Magias', type: 'LISTA', columns: [{ label: ' ', type: 'TEXTO' }] }])).toBe('Magias: dê um nome para cada coluna')
    expect(
      sheetFieldsError([{ label: 'Magias', type: 'LISTA', columns: Array.from({ length: 7 }, (_, i) => ({ label: `C${i}`, type: 'TEXTO' as const })) }]),
    ).toBe('Magias: até 6 colunas')
    expect(sheetFieldsError([ARMAS])).toBeNull()
    expect(fieldDetail(ARMAS)).toBe('Nome / Dano / Alcance')
  })

  it('ids das colunas novas e o payload do sistema', () => {
    expect(newColumnId([{ id: 'k1', label: 'A', type: 'TEXTO' }, { id: 'k3', label: 'B', type: 'TEXTO' }])).toBe('k2')
    expect(
      systemPayload({
        ...emptySystemForm(),
        name: 'Fantasia',
        sheetFields: [{ id: 'c1', label: 'Armas', type: 'LISTA', columns: [{ label: ' Nome ', type: 'TEXTO' }, { id: 'k2', label: 'Dano', type: 'ROLAGEM' }] }],
      }).sheetFields,
    ).toEqual([{ id: 'c1', label: 'Armas', type: 'LISTA', columns: [{ label: 'Nome', type: 'TEXTO' }, { id: 'k2', label: 'Dano', type: 'ROLAGEM' }] }])
    expect(previewFields([{ label: 'L', type: 'LISTA', columns: [{ label: '', type: 'NUMERO' }] }])[0]!.columns).toEqual([
      { id: 'previa-0', label: '(sem nome)', type: 'NUMERO' },
    ])
  })

  it('as linhas: payload limpo, nome da linha, células e contagem', () => {
    const values: SheetValues = { for: 3, armas: [{ k1: ' Espada ', k2: '1d8 + {FOR}', k3: 1, extra: 'x' }, { k1: '  ' }, { k2: '2d6', k3: 99999 }] }
    expect(sheetValuesPayload(FIELDS, values)).toEqual({
      for: 3,
      armas: [{ k1: 'Espada', k2: '1d8 + {FOR}', k3: 1 }, { k2: '2d6', k3: 9999 }],
    })
    const rows = listRows(values, ARMAS)
    expect(listRowTitle(ARMAS, rows[0]!, 0)).toBe(' Espada ')
    expect(listRowTitle(ARMAS, rows[2]!, 2)).toBe('Armas 3')
    const context = sheetContext(FIELDS, values)
    expect(listCellText(rows[0]!, ARMAS.columns![1]!, context)).toBe('1d8+3')
    expect(listCellText(rows[0]!, ARMAS.columns![1]!)).toBe('1d8 + {FOR}')
    expect(listCellText(rows[1]!, ARMAS.columns![2]!, context)).toBe('—')
    expect(displayValue(ARMAS, values)).toBe('3 itens')
    expect(displayValue(ARMAS, {})).toBe('—')
    expect(listRows({ armas: 'x' }, ARMAS)).toEqual([])
  })
})
