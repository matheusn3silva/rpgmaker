import { successThresholds, testFormula, testOutcome } from './test-rules'

/** Tabela do PDF "Sistemas Importantes": valor → [Normal, Bom, Extremo] (null = "x"). */
const PDF_TABLE: [number, number | null, number | null, number | null][] = [
  [1, 20, null, null],
  [2, 19, 20, null],
  [3, 18, 20, null],
  [4, 17, 19, null],
  [5, 16, 19, 20],
  [6, 15, 18, 20],
  [7, 14, 18, 20],
  [8, 13, 17, 20],
  [9, 12, 17, 20],
  [10, 11, 16, 19],
  [11, 10, 16, 19],
  [12, 9, 15, 19],
  [13, 8, 15, 19],
  [14, 7, 14, 19],
  [15, 6, 14, 18],
  [16, 5, 13, 18],
  [17, 4, 13, 18],
  [18, 3, 12, 18],
  [19, 2, 12, 18],
  [20, 1, 11, 17],
]

describe('successThresholds', () => {
  it.each(PDF_TABLE)('valor %i → Normal %s, Bom %s, Extremo %s', (value, normal, good, extreme) => {
    expect(successThresholds(value)).toEqual({ normal, good, extreme })
  })

  it('valor 0: nenhum sucesso possível', () => {
    expect(successThresholds(0)).toEqual({ normal: null, good: null, extreme: null })
  })

  it('acima de 20 usa a última linha da tabela', () => {
    expect(successThresholds(35)).toEqual(successThresholds(20))
  })
})

describe('testOutcome', () => {
  it('níveis de sucesso pela tabela (valor 10: 11+, 16+, 19+)', () => {
    expect(testOutcome(10, 10)).toBe('FRACASSO')
    expect(testOutcome(11, 10)).toBe('NORMAL')
    expect(testOutcome(15, 10)).toBe('NORMAL')
    expect(testOutcome(16, 10)).toBe('BOM')
    expect(testOutcome(19, 10)).toBe('EXTREMO')
  })

  it('20 natural é Crítico; 1 natural é Desastre, mesmo com valor alto', () => {
    expect(testOutcome(20, 1)).toBe('CRITICO')
    expect(testOutcome(20, 12)).toBe('CRITICO')
    expect(testOutcome(1, 20)).toBe('DESASTRE')
  })

  it('com 1 ponto só o 20 acerta (5%)', () => {
    expect(testOutcome(19, 1)).toBe('FRACASSO')
    expect(testOutcome(20, 1)).toBe('CRITICO')
  })

  it('sem pontos não há sucesso', () => {
    expect(testOutcome(20, 0)).toBe('FRACASSO')
  })
})

describe('testFormula', () => {
  it('normal, vantagem e desvantagem', () => {
    expect(testFormula('NORMAL')).toBe('1d20')
    expect(testFormula('VANTAGEM')).toBe('2d20kh1')
    expect(testFormula('DESVANTAGEM')).toBe('2d20kl1')
  })
})
