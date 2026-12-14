import { initiativeFormula, initiativeRoll, initiativeScore, initiativeTest } from './initiative-roll'

describe('teste de iniciativa', () => {
  it('fórmula: o teste de atributo do sistema; sem atributo, 1d20', () => {
    expect(initiativeFormula('D20_TABELA', 'NORMAL', 14)).toBe('1d20')
    expect(initiativeFormula('D20_TABELA', 'VANTAGEM', 14)).toBe('2d20kh1')
    expect(initiativeFormula('D20_MODIFICADOR', 'NORMAL', 14)).toBe('1d20+2')
    expect(initiativeFormula('D100_ABAIXO', 'NORMAL', 50)).toBe('1d100')
    expect(initiativeFormula('D20_TABELA', 'NORMAL', null)).toBe('1d20')
    expect(initiativeFormula('D20_MODIFICADOR', 'DESVANTAGEM', null)).toBe('2d20kl1')
  })

  it('RPG Maker: Crítico > Extremo > Bom > Normal > Fracasso > Desastre; empate no nível, o maior dado', () => {
    // DES 10: Normal a partir de 11, Bom de 16, Extremo de 19
    const score = (natural: number, value = 10) => initiativeScore('D20_TABELA', initiativeRoll('D20_TABELA', value, natural, natural))
    expect(initiativeRoll('D20_TABELA', 10, 17, 17).outcome).toBe('BOM')
    const ordered = [score(20), score(19), score(17), score(16), score(12), score(11), score(10), score(2), score(1)]
    expect([...ordered].sort((a, b) => b - a)).toEqual(ordered)
    // Mesmo nível com DES diferentes: vale o dado (DES 20 tem Extremo a partir de 17; DES 10, de 19)
    expect(score(19, 10)).toBeGreaterThan(score(18, 20))
    // O nível vale mais que o dado: Bom com 16 vence Normal com 15 de outra DES
    expect(score(16, 10)).toBeGreaterThan(score(15, 6))
  })

  it('d100: a mesma ordem dos níveis; empate, o menor dado', () => {
    const score = (natural: number) => initiativeScore('D100_ABAIXO', initiativeRoll('D100_ABAIXO', 50, natural, natural))
    expect(score(5)).toBeGreaterThan(score(9)) // Extremo (até 10): menor primeiro
    expect(score(9)).toBeGreaterThan(score(20)) // Extremo > Bom
    expect(score(40)).toBeGreaterThan(score(60)) // Normal > Fracasso
    expect(score(60)).toBeGreaterThan(score(100)) // Fracasso > Desastre
  })

  it('regras sem níveis: o maior total; empate, o maior dado', () => {
    const score = (natural: number, total: number) => initiativeScore('D20_MODIFICADOR', initiativeRoll('D20_MODIFICADOR', 14, natural, total))
    expect(score(10, 12)).toBeGreaterThan(score(9, 11))
    expect(score(12, 12)).toBeGreaterThan(score(10, 12))
    expect(score(1, -4)).toBeLessThan(score(2, 0))
    expect(initiativeRoll('D20_MODIFICADOR', 14, 20, 22).outcome).toBe('CRITICO')
  })

  it('sem atributo: vale o dado, sem nível', () => {
    const roll = initiativeRoll('D20_TABELA', null, 13, 13)
    expect(roll).toEqual({ natural: 13, total: 13, outcome: null })
    expect(initiativeScore('D20_TABELA', roll)).toBeGreaterThan(initiativeScore('D20_TABELA', initiativeRoll('D20_TABELA', null, 12, 12)))
  })

  it('o chat mostra como um teste de atributo, com o nome "Iniciativa (DES)"', () => {
    const roll = initiativeRoll('D20_TABELA', 10, 17, 17)
    expect(initiativeTest('D20_TABELA', 'DES', 10, 'NORMAL', roll)).toEqual({
      kind: 'ATRIBUTO',
      name: 'Iniciativa (DES)',
      value: 10,
      mode: 'NORMAL',
      rule: 'D20_TABELA',
      natural: 17,
      outcome: 'BOM',
      thresholds: { normal: 11, good: 16, extreme: 19 },
    })
    expect(initiativeTest('D20_TABELA', 'DES', 10, 'VANTAGEM', roll, ['Abençoado']).effects).toEqual(['Abençoado'])
  })
})
