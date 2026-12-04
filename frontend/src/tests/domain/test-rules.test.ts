import { describe, expect, it } from 'vitest'
import { describeThresholds, successThresholds } from '@/domain/test-rules'

describe('successThresholds (igual à tabela do PDF e ao servidor)', () => {
  it.each([
    [1, 20, null, null],
    [4, 17, 19, null],
    [5, 16, 19, 20],
    [10, 11, 16, 19],
    [15, 6, 14, 18],
    [20, 1, 11, 17],
  ])('valor %i → %s / %s / %s', (value, normal, good, extreme) => {
    expect(successThresholds(value)).toEqual({ normal, good, extreme })
  })

  it('0 ou inválido: impossível; acima de 20 usa a linha 20', () => {
    expect(successThresholds(0)).toEqual({ normal: null, good: null, extreme: null })
    expect(successThresholds(Number.NaN)).toEqual({ normal: null, good: null, extreme: null })
    expect(successThresholds(30)).toEqual(successThresholds(20))
  })
})

describe('describeThresholds', () => {
  it('texto curto para a ficha', () => {
    expect(describeThresholds(successThresholds(10))).toBe('Normal 11+ · Bom 16+ · Extremo 19+')
    expect(describeThresholds(successThresholds(2))).toBe('Normal 19+ · Bom 20')
    expect(describeThresholds(successThresholds(0))).toBe('Sem pontos: não há sucesso possível')
  })
})
