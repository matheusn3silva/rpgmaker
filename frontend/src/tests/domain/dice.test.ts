import { describe, expect, it } from 'vitest'
import { describeRoll, looksLikeFormula, naturalResult, parseChatInput, proficiencyFormula } from '@/domain/dice'
import type { RollResult } from '@/types/play.types'

describe('proficiencyFormula', () => {
  it('1dX + valor (igual ao servidor)', () => {
    expect(proficiencyFormula(7, 20)).toBe('1d20+7')
    expect(proficiencyFormula(0, 6)).toBe('1d6')
    expect(proficiencyFormula(-1, 8)).toBe('1d8-1')
  })
})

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
