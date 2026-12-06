import { describe, expect, it } from 'vitest'
import {
  describePercent,
  describeTest,
  describeThresholds,
  isTestRule,
  percentThresholds,
  successThresholds,
  TEST_OUTCOMES,
  TEST_RULE_INFO,
  TEST_RULES,
  testRuleInfo,
  testRuleOptions,
  testThresholds, abilityModifier, attributeDiceCount, modifierBonus } from '@/domain/test-rules'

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

describe('percentThresholds e describePercent (d100)', () => {
  it('igual ao servidor', () => {
    expect(percentThresholds(50)).toEqual({ normal: 50, good: 25, extreme: 10 })
    expect(percentThresholds(4)).toEqual({ normal: 4, good: 2, extreme: null })
    expect(percentThresholds(250)).toEqual(percentThresholds(100))
  })

  it('texto curto', () => {
    expect(describePercent(percentThresholds(50))).toBe('Normal até 50 · Bom até 25 · Extremo até 10')
    expect(describePercent(percentThresholds(0))).toBe('Sem pontos: não há sucesso possível')
  })
})

describe('describeTest (texto pela regra do sistema)', () => {
  it('cada regra explica o que é preciso tirar', () => {
    expect(describeTest('D20_TABELA', 10)).toBe('Normal 11+ · Bom 16+ · Extremo 19+')
    expect(describeTest('D100_ABAIXO', 40)).toBe('Normal até 40 · Bom até 20 · Extremo até 8')
    expect(describeTest('D20_MAIS_VALOR', 5)).toMatch(/dificuldade/)
    expect(describeTest('DADOS_2D6', 1)).toMatch(/^10\+ sucesso/)
  })

  it('regra desconhecida cai na do RPG Maker', () => {
    expect(describeTest('XYZ', 10)).toBe(describeTest('D20_TABELA', 10))
    expect(testRuleInfo(null)).toBe(TEST_RULE_INFO.D20_TABELA)
  })
})

describe('regras de teste', () => {
  it('todas têm nome, explicação e os três modos', () => {
    for (const rule of TEST_RULES) {
      const info = TEST_RULE_INFO[rule]
      expect(info.label && info.description && info.dice).toBeTruthy()
      expect(Object.keys(info.modes)).toEqual(['NORMAL', 'VANTAGEM', 'DESVANTAGEM'])
    }
    expect(testRuleOptions().map((o) => o.value)).toEqual([...TEST_RULES])
  })

  it('isTestRule', () => {
    expect(isTestRule('D100_ABAIXO')).toBe(true)
    expect(isTestRule('DND')).toBe(false)
    expect(isTestRule(3)).toBe(false)
  })

  it('testThresholds só nas regras com níveis', () => {
    expect(testThresholds('D20_TABELA', 10)).toEqual(successThresholds(10))
    expect(testThresholds('DADOS_2D6', 10)).toBeNull()
  })

  it('resultados novos têm nome', () => {
    expect(TEST_OUTCOMES.PARCIAL.label).toBe('Sucesso com custo')
    expect(TEST_OUTCOMES.SUCESSO.tone).toBe('success')
  })
})

describe('regras estilo D&D e Ordem Paranormal', () => {
  it('D&D: modificador do atributo; perícia soma o bônus e o modificador do atributo dela', () => {
    expect(abilityModifier(14)).toBe(2)
    expect(abilityModifier(9)).toBe(-1)
    expect(modifierBonus(16, { kind: 'ATRIBUTO' })).toBe(3)
    expect(modifierBonus(2, { kind: 'PERICIA', attribute: 15 })).toBe(4)
    expect(modifierBonus(2, { kind: 'PERICIA' })).toBe(2)
    expect(describeTest('D20_MODIFICADOR', 8)).toBe('Bônus −1 · o Mestre compara com a CD')
    expect(describeTest('D20_MODIFICADOR', 10)).toBe('Sem bônus · o Mestre compara com a CD')
    expect(describeTest('D20_MODIFICADOR', 2, { kind: 'PERICIA', attribute: 14 })).toBe('Bônus +4 · o Mestre compara com a CD')
  })

  it('Ordem Paranormal: um d20 por ponto do atributo; perícia usa o do atributo dela', () => {
    expect(attributeDiceCount(3, { kind: 'ATRIBUTO' })).toBe(3)
    expect(attributeDiceCount(5, { kind: 'PERICIA', attribute: 2 })).toBe(2)
    expect(attributeDiceCount(5, { kind: 'PERICIA' })).toBe(1)
    expect(describeTest('D20_DADOS_ATRIBUTO', 3)).toBe('3 dados, fica o maior · o Mestre compara com a DT')
    expect(describeTest('D20_DADOS_ATRIBUTO', 0)).toBe('2 dados, fica o menor · o Mestre compara com a DT')
    expect(describeTest('D20_DADOS_ATRIBUTO', 5, { kind: 'PERICIA', attribute: 1 })).toBe('1 dado · bônus +5 · o Mestre compara com a DT')
  })

  it('as duas aparecem na lista de regras', () => {
    expect(testRuleOptions().map((o) => o.value)).toEqual(expect.arrayContaining(['D20_MODIFICADOR', 'D20_DADOS_ATRIBUTO']))
  })
})
