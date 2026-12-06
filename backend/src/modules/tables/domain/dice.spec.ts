import { DICE_LIMITS, formatTerms, parseFormula, parseRepeatFormula, roll, rollRepeated, rollTerms } from './dice'

/** Dado "viciado" para os testes: devolve os valores na ordem. */
function sequence(...values: number[]) {
  let i = 0
  return () => values[i++ % values.length]!
}

describe('parseFormula', () => {
  it('lê dados, números e sinais, ignorando espaços e maiúsculas', () => {
    const parsed = parseFormula(' 2D6 + 1d4 - 1 ')
    expect(parsed).toEqual({
      ok: true,
      formula: '2d6+1d4-1',
      terms: [
        { kind: 'dice', sign: 1, count: 2, sides: 6 },
        { kind: 'dice', sign: 1, count: 1, sides: 4 },
        { kind: 'flat', sign: -1, value: 1 },
      ],
    })
  })

  it('d20 sem quantidade = 1 dado; d% = d100', () => {
    expect(parseFormula('d20')).toMatchObject({ ok: true, formula: '1d20' })
    expect(parseFormula('d%')).toMatchObject({ ok: true, formula: '1d100' })
  })

  it('vantagem e desvantagem (kh / kl)', () => {
    expect(parseFormula('2d20kh1+3')).toMatchObject({ ok: true, terms: [{ keep: { mode: 'kh', count: 1 } }, { value: 3 }] })
    expect(parseFormula('2d20kl1')).toMatchObject({ ok: true })
    expect(parseFormula('2d20kh3')).toEqual({ ok: false, error: 'Em 2d20kh3, fique com 1 a 2 dados' })
  })

  it('recusa o que não é rolagem, com mensagem amigável', () => {
    expect(parseFormula('')).toEqual({ ok: false, error: 'Digite uma rolagem, como 1d20+3' })
    expect(parseFormula('banana')).toMatchObject({ ok: false, error: expect.stringContaining('Não entendi') })
    expect(parseFormula('1d20++3')).toEqual({ ok: false, error: 'Faltou algo entre os sinais da rolagem' })
    expect(parseFormula('5')).toEqual({ ok: false, error: 'Inclua pelo menos um dado, como 1d20' })
  })

  it('respeita os limites', () => {
    expect(parseFormula('0d6')).toMatchObject({ ok: false })
    expect(parseFormula(`${DICE_LIMITS.maxCount + 1}d6`)).toMatchObject({ ok: false })
    expect(parseFormula('1d1')).toMatchObject({ ok: false })
    expect(parseFormula('1d1001')).toMatchObject({ ok: false })
    expect(parseFormula('1d6+1001')).toMatchObject({ ok: false })
    expect(parseFormula('50d6+50d6+1d6')).toMatchObject({ ok: false, error: expect.stringContaining('100 dados') })
    expect(parseFormula(Array(11).fill('1d4').join('+'))).toMatchObject({ ok: false })
  })
})

describe('rollTerms', () => {
  it('soma os dados e os números', () => {
    const result = roll('2d6+3', sequence(4, 5))
    expect(result.total).toBe(12)
    expect(result.terms[0]).toMatchObject({ rolls: [4, 5], kept: [true, true], subtotal: 9 })
  })

  it('subtrai termos negativos', () => {
    expect(roll('1d20-1d4-2', sequence(15, 3)).total).toBe(10)
  })

  it('kh fica com os maiores e kl com os menores (empate: o primeiro)', () => {
    expect(roll('4d6kh3', sequence(2, 6, 2, 5)).terms[0]).toMatchObject({ kept: [true, true, false, true], subtotal: 13 })
    expect(roll('2d20kl1', sequence(17, 4)).total).toBe(4)
  })

  it('o dado de verdade fica entre 1 e o número de lados', () => {
    for (let i = 0; i < 200; i++) {
      const value = roll('1d6').total
      expect(value).toBeGreaterThanOrEqual(1)
      expect(value).toBeLessThanOrEqual(6)
    }
  })

  it('formatTerms devolve a fórmula limpa', () => {
    const parsed = parseFormula('- 1d4 + 2')
    if (!parsed.ok) throw new Error(parsed.error)
    expect(formatTerms(parsed.terms)).toBe('-1d4+2')
    expect(rollTerms(parsed.formula, parsed.terms, sequence(3)).total).toBe(-1)
  })

  it('roll lança a mensagem amigável quando a fórmula é inválida', () => {
    expect(() => roll('xyz')).toThrow('Não entendi')
  })
})

describe('rolagem repetida (N#)', () => {
  it('3#1d20+3 rola três vezes, cada uma com o seu total', () => {
    const parsed = parseRepeatFormula(' 3 # 1D20 + 3 ')
    expect(parsed).toMatchObject({ ok: true, formula: '3#1d20+3', times: 3, base: '1d20+3' })
    if (!parsed.ok) throw new Error(parsed.error)
    const result = rollRepeated(parsed, sequence(14, 9, 8))
    expect(result.formula).toBe('3#1d20+3')
    expect(result.repeat!.map((r) => r.total)).toEqual([17, 12, 11])
    expect(result.repeat!.every((r) => r.formula === '1d20+3')).toBe(true)
    // Em cima fica o primeiro resultado (para quem não conhece a repetição)
    expect(result.total).toBe(17)
  })

  it('sem # (ou 1#) é a rolagem comum, sem repeat', () => {
    const plain = parseRepeatFormula('1d20+3')
    expect(plain).toMatchObject({ ok: true, formula: '1d20+3', times: 1 })
    expect(parseRepeatFormula('1#1d20')).toMatchObject({ ok: true, formula: '1d20', times: 1 })
    if (!plain.ok) throw new Error(plain.error)
    expect(rollRepeated(plain, sequence(5))).not.toHaveProperty('repeat')
  })

  it('limites e erros com mensagem amigável', () => {
    expect(parseRepeatFormula('0#1d20')).toEqual({ ok: false, error: `Repita de 1 a ${DICE_LIMITS.maxRepeat} vezes` })
    expect(parseRepeatFormula(`${DICE_LIMITS.maxRepeat + 1}#1d20`)).toMatchObject({ ok: false })
    expect(parseRepeatFormula('3#')).toEqual({ ok: false, error: 'Digite uma rolagem, como 1d20+3' })
    expect(parseRepeatFormula('1d20#3')).toMatchObject({ ok: false, error: expect.stringContaining('antes do #') })
    expect(parseRepeatFormula('3#2#1d20')).toMatchObject({ ok: false })
    expect(parseRepeatFormula('3#40d6')).toMatchObject({ ok: false, error: expect.stringContaining('somando as repetições') })
    expect(parseRepeatFormula('2#50d6')).toMatchObject({ ok: true })
  })
})
