import { BASE_PARTS, normalizeBaseParts, normalizeLifeField, readBaseParts, readLifeField, sheetMaxLife } from './base-parts'
import type { SheetField } from './sheet-template'

const fields: SheetField[] = [
  { id: 'pv', label: 'Pontos de Vida', type: 'RECURSO' },
  { id: 'for', label: 'Força', type: 'ATRIBUTO' },
]

describe('partes da ficha base por sistema', () => {
  it('aceita qualquer combinação que respeite as dependências, na ordem da ficha', () => {
    expect(normalizeBaseParts(['PERICIAS', 'ATRIBUTOS'])).toEqual({ ok: true, value: ['ATRIBUTOS', 'PERICIAS'] })
    expect(normalizeBaseParts([])).toEqual({ ok: true, value: [] })
    expect(normalizeBaseParts(['HABILIDADES', 'ARQUETIPO', 'ATRIBUTOS', 'ATRIBUTOS'])).toEqual({ ok: true, value: ['ARQUETIPO', 'ATRIBUTOS', 'HABILIDADES'] })
  })

  it('Arquétipo precisa dos Atributos; Habilidades precisam do Arquétipo', () => {
    expect(normalizeBaseParts(['ARQUETIPO'])).toEqual({ ok: false, error: 'Arquétipo precisa de Atributos' })
    expect(normalizeBaseParts(['ATRIBUTOS', 'HABILIDADES'])).toEqual({ ok: false, error: 'Habilidades precisa de Arquétipo' })
    expect(normalizeBaseParts(['MAGIA'])).toEqual({ ok: false, error: 'Parte da ficha inválida' })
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
