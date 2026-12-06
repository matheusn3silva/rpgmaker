import { abilityModifier, evaluateTest, percentThresholds, successThresholds, testFormula, testOutcome, testThresholds } from './test-rules'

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
  it('tabela d20: normal, vantagem e desvantagem (o valor não soma)', () => {
    expect(testFormula('D20_TABELA', 'NORMAL', 12)).toBe('1d20')
    expect(testFormula('D20_TABELA', 'VANTAGEM')).toBe('2d20kh1')
    expect(testFormula('D20_TABELA', 'DESVANTAGEM')).toBe('2d20kl1')
  })

  it('d20 + valor soma o valor (sem "+0")', () => {
    expect(testFormula('D20_MAIS_VALOR', 'NORMAL', 5)).toBe('1d20+5')
    expect(testFormula('D20_MAIS_VALOR', 'VANTAGEM', 0)).toBe('2d20kh1')
  })

  it('d100: a vantagem fica com o MENOR dado', () => {
    expect(testFormula('D100_ABAIXO', 'NORMAL', 40)).toBe('1d100')
    expect(testFormula('D100_ABAIXO', 'VANTAGEM')).toBe('2d100kl1')
    expect(testFormula('D100_ABAIXO', 'DESVANTAGEM')).toBe('2d100kh1')
  })

  it('2d6: vantagem rola 3 e fica com os 2 maiores', () => {
    expect(testFormula('DADOS_2D6', 'NORMAL', 2)).toBe('2d6+2')
    expect(testFormula('DADOS_2D6', 'VANTAGEM', 1)).toBe('3d6kh2+1')
    expect(testFormula('DADOS_2D6', 'DESVANTAGEM', 0)).toBe('3d6kl2')
  })

  it('valores fora do limite não quebram a fórmula', () => {
    expect(testFormula('D20_MAIS_VALOR', 'NORMAL', -3)).toBe('1d20')
    expect(testFormula('D20_MAIS_VALOR', 'NORMAL', 5000)).toBe('1d20+1000')
  })
})

describe('percentThresholds (d100)', () => {
  it('valor 50: Normal até 50, Bom até 25, Extremo até 10', () => {
    expect(percentThresholds(50)).toEqual({ normal: 50, good: 25, extreme: 10 })
  })

  it('valores baixos tornam níveis impossíveis', () => {
    expect(percentThresholds(4)).toEqual({ normal: 4, good: 2, extreme: null })
    expect(percentThresholds(0)).toEqual({ normal: null, good: null, extreme: null })
  })

  it('acima de 100 usa 100', () => {
    expect(percentThresholds(250)).toEqual(percentThresholds(100))
  })
})

describe('testThresholds', () => {
  it('só as regras com níveis têm limites', () => {
    expect(testThresholds('D20_TABELA', 10)).toEqual(successThresholds(10))
    expect(testThresholds('D100_ABAIXO', 10)).toEqual(percentThresholds(10))
    expect(testThresholds('D20_MAIS_VALOR', 10)).toBeNull()
    expect(testThresholds('DADOS_2D6', 10)).toBeNull()
  })
})

describe('evaluateTest', () => {
  it('tabela d20 = testOutcome', () => {
    expect(evaluateTest('D20_TABELA', 10, 16, 16)).toBe(testOutcome(16, 10))
  })

  it('d20 + valor: só 20 e 1 naturais decidem; o resto fica com o Mestre', () => {
    expect(evaluateTest('D20_MAIS_VALOR', 5, 20, 25)).toBe('CRITICO')
    expect(evaluateTest('D20_MAIS_VALOR', 5, 1, 6)).toBe('DESASTRE')
    expect(evaluateTest('D20_MAIS_VALOR', 5, 12, 17)).toBeNull()
  })

  it('d100 abaixo do valor (valor 50)', () => {
    expect(evaluateTest('D100_ABAIXO', 50, 1, 1)).toBe('CRITICO')
    expect(evaluateTest('D100_ABAIXO', 50, 10, 10)).toBe('EXTREMO')
    expect(evaluateTest('D100_ABAIXO', 50, 25, 25)).toBe('BOM')
    expect(evaluateTest('D100_ABAIXO', 50, 50, 50)).toBe('NORMAL')
    expect(evaluateTest('D100_ABAIXO', 50, 51, 51)).toBe('FRACASSO')
    expect(evaluateTest('D100_ABAIXO', 100, 100, 100)).toBe('DESASTRE')
  })

  it('d100 sem pontos: nem o 1 acerta', () => {
    expect(evaluateTest('D100_ABAIXO', 0, 1, 1)).toBe('FRACASSO')
  })

  it('2d6 por faixas do total', () => {
    expect(evaluateTest('DADOS_2D6', 1, 9, 10)).toBe('SUCESSO')
    expect(evaluateTest('DADOS_2D6', 0, 7, 7)).toBe('PARCIAL')
    expect(evaluateTest('DADOS_2D6', 0, 9, 9)).toBe('PARCIAL')
    expect(evaluateTest('DADOS_2D6', 0, 6, 6)).toBe('FRACASSO')
  })
})

describe('D20_MODIFICADOR (5ª edição)', () => {
  it('modificador do atributo: (valor − 10) ÷ 2, para baixo', () => {
    expect([1, 8, 9, 10, 11, 12, 15, 20].map(abilityModifier)).toEqual([-5, -1, -1, 0, 0, 1, 2, 5])
  })

  it('atributo soma o modificador; perícia, o bônus e o modificador do atributo dela', () => {
    expect(testFormula('D20_MODIFICADOR', 'NORMAL', 14)).toBe('1d20+2')
    expect(testFormula('D20_MODIFICADOR', 'NORMAL', 8, { kind: 'ATRIBUTO' })).toBe('1d20-1')
    expect(testFormula('D20_MODIFICADOR', 'NORMAL', 10)).toBe('1d20')
    expect(testFormula('D20_MODIFICADOR', 'VANTAGEM', 2, { kind: 'PERICIA', attribute: 16 })).toBe('2d20kh1+5')
    expect(testFormula('D20_MODIFICADOR', 'DESVANTAGEM', 0, { kind: 'PERICIA', attribute: 6 })).toBe('2d20kl1-2')
    // Perícia sem atributo: só o valor
    expect(testFormula('D20_MODIFICADOR', 'NORMAL', 3, { kind: 'PERICIA' })).toBe('1d20+3')
  })

  it('20 natural é Crítico e 1 é Desastre; o resto o Mestre decide pela CD', () => {
    expect(evaluateTest('D20_MODIFICADOR', 14, 20, 22)).toBe('CRITICO')
    expect(evaluateTest('D20_MODIFICADOR', 14, 1, 3)).toBe('DESASTRE')
    expect(evaluateTest('D20_MODIFICADOR', 14, 12, 14)).toBeNull()
    expect(testThresholds('D20_MODIFICADOR', 14)).toBeNull()
  })
})

describe('D20_DADOS_ATRIBUTO (Ordem Paranormal)', () => {
  it('um d20 por ponto do atributo, fica o maior; 0 = 2d20, fica o menor', () => {
    expect(testFormula('D20_DADOS_ATRIBUTO', 'NORMAL', 1)).toBe('1d20')
    expect(testFormula('D20_DADOS_ATRIBUTO', 'NORMAL', 3)).toBe('3d20kh1')
    expect(testFormula('D20_DADOS_ATRIBUTO', 'NORMAL', 0)).toBe('2d20kl1')
    expect(testFormula('D20_DADOS_ATRIBUTO', 'NORMAL', -1)).toBe('3d20kl1')
  })

  it('vantagem = +1 dado; desvantagem = −1 dado', () => {
    expect(testFormula('D20_DADOS_ATRIBUTO', 'VANTAGEM', 2)).toBe('3d20kh1')
    expect(testFormula('D20_DADOS_ATRIBUTO', 'DESVANTAGEM', 1)).toBe('2d20kl1')
    expect(testFormula('D20_DADOS_ATRIBUTO', 'VANTAGEM', 0)).toBe('1d20')
  })

  it('perícia rola os dados do atributo dela e soma o treino (sem atributo, 1 dado)', () => {
    expect(testFormula('D20_DADOS_ATRIBUTO', 'NORMAL', 5, { kind: 'PERICIA', attribute: 2 })).toBe('2d20kh1+5')
    expect(testFormula('D20_DADOS_ATRIBUTO', 'NORMAL', 10, { kind: 'PERICIA', attribute: 0 })).toBe('2d20kl1+10')
    expect(testFormula('D20_DADOS_ATRIBUTO', 'NORMAL', 0, { kind: 'PERICIA' })).toBe('1d20')
  })

  it('no máximo 20 dados; o Mestre decide pela DT', () => {
    expect(testFormula('D20_DADOS_ATRIBUTO', 'VANTAGEM', 99)).toBe('20d20kh1')
    expect(evaluateTest('D20_DADOS_ATRIBUTO', 3, 20, 20)).toBeNull()
  })
})
