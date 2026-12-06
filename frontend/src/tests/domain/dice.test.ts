import { describe, expect, it } from 'vitest'
import { describeRoll, looksLikeFormula, looksLikeRoll, naturalResult, parseChatInput } from '@/domain/dice'
import type { RollResult } from '@/types/play.types'

describe('parseChatInput', () => {
  it('/r e /rolar viram rolagem, com nome opcional', () => {
    expect(parseChatInput('/r 2d6+3 Dano de fogo')).toEqual({ kind: 'roll', formula: '2d6+3', label: 'Dano de fogo' })
    expect(parseChatInput('/rolar d20')).toEqual({ kind: 'roll', formula: 'd20' })
  })

  it('só a fórmula também rola', () => {
    expect(parseChatInput(' 1d20 + 5 ')).toEqual({ kind: 'roll', formula: '1d20+5' })
    expect(parseChatInput('4d6kh3')).toEqual({ kind: 'roll', formula: '4d6kh3' })
  })

  it('o resto é mensagem', () => {
    expect(parseChatInput('Vou abrir a porta')).toEqual({ kind: 'text', text: 'Vou abrir a porta' })
    expect(parseChatInput('d20 é o melhor dado')).toEqual({ kind: 'text', text: 'd20 é o melhor dado' })
    expect(parseChatInput('12')).toEqual({ kind: 'text', text: '12' })
  })
})

describe('looksLikeFormula', () => {
  it('reconhece fórmulas', () => {
    expect(looksLikeFormula('2d20kl1-1')).toBe(true)
    expect(looksLikeFormula('d%')).toBe(true)
    expect(looksLikeFormula('dado')).toBe(false)
  })
})

const roll = (rolls: number[], kept = rolls.map(() => true), sides = 20): RollResult => ({
  formula: `${rolls.length}d${sides}+2`,
  terms: [
    { kind: 'dice', sign: 1, count: rolls.length, sides, rolls, kept, subtotal: rolls.filter((_, i) => kept[i]).reduce((a, b) => a + b, 0) },
    { kind: 'flat', sign: 1, value: 2, subtotal: 2 },
  ],
  total: rolls.filter((_, i) => kept[i]).reduce((a, b) => a + b, 0) + 2,
})

describe('describeRoll', () => {
  it('mostra os dados (os descartados entre parênteses) e o total', () => {
    expect(describeRoll(roll([4, 5], [true, true], 6))).toBe('2d6 [4, 5] + 2 = 11')
    expect(describeRoll(roll([3, 18], [false, true]))).toBe('2d20 [(3), 18] + 2 = 20')
  })
})

describe('naturalResult', () => {
  it('20 natural = crítico; 1 natural = falha', () => {
    expect(naturalResult(roll([20]))).toBe('critical')
    expect(naturalResult(roll([1]))).toBe('fumble')
    expect(naturalResult(roll([11]))).toBeNull()
  })

  it('com vantagem, vale o dado que contou', () => {
    expect(naturalResult(roll([1, 20], [false, true]))).toBe('critical')
  })

  it('outros dados não contam', () => {
    expect(naturalResult(roll([6], [true], 6))).toBeNull()
  })
})

describe('rolagem repetida (N#)', () => {
  const line = (roll: number, total: number): RollResult => ({
    formula: '1d20+3',
    terms: [
      { kind: 'dice', sign: 1, count: 1, sides: 20, rolls: [roll], kept: [true], subtotal: roll },
      { kind: 'flat', sign: 1, value: 3, subtotal: 3 },
    ],
    total,
  })

  it('o chat reconhece 3#1d20+3 (com ou sem espaços e com /r)', () => {
    expect(looksLikeRoll('3#1d20+3')).toBe(true)
    expect(looksLikeRoll('3 # 1d20 + 3')).toBe(true)
    expect(looksLikeRoll('3#banana')).toBe(false)
    expect(looksLikeRoll('#1d20')).toBe(false)
    expect(parseChatInput('3#1d20+3')).toEqual({ kind: 'roll', formula: '3#1d20+3' })
    expect(parseChatInput('/r 2#1d20+5 Ataques')).toEqual({ kind: 'roll', formula: '2#1d20+5', label: 'Ataques' })
    expect(parseChatInput('#hashtag')).toEqual({ kind: 'text', text: '#hashtag' })
  })

  it('descreve cada resultado em ordem', () => {
    const roll: RollResult = { ...line(14, 17), formula: '2#1d20+3', repeat: [line(14, 17), line(9, 12)] }
    expect(describeRoll(roll)).toBe('1ª: 1d20 [14] + 3 = 17; 2ª: 1d20 [9] + 3 = 12')
  })
})
