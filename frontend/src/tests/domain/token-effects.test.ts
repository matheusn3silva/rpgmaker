import { describe, expect, test } from 'vitest'
import {
  EFFECT_LIMITS,
  EFFECT_PRESETS,
  effectError,
  effectPayload,
  effectSummary,
  emptyEffect,
  hitAmount,
  hpWithShield,
  testEffects,
  testModeWithEffects,
} from '@/domain/token-effects'

describe('hpWithShield (barra de Vida com escudo)', () => {
  test('cabe no máximo: Vida e escudo em proporção do máximo', () => {
    expect(hpWithShield(6, 2, 10)).toEqual({ hp: 60, shield: 20 })
  })

  test('passou do máximo: a barra vale Vida + escudo', () => {
    expect(hpWithShield(10, 10, 10)).toEqual({ hp: 50, shield: 50 })
  })

  test('sem máximo e sem nada, a barra fica vazia', () => {
    expect(hpWithShield(0, 0, 0)).toEqual({ hp: 0, shield: 0 })
  })

  test('arredonda para uma casa decimal', () => {
    expect(hpWithShield(1, 0, 3)).toEqual({ hp: 33.3, shield: 0 })
  })
})

describe('testModeWithEffects (igual ao servidor)', () => {
  test('efeito dá vantagem ou desvantagem', () => {
    expect(testModeWithEffects('NORMAL', [{ test: 'VANTAGEM' }])).toBe('VANTAGEM')
    expect(testModeWithEffects('NORMAL', [{ test: 'DESVANTAGEM' }])).toBe('DESVANTAGEM')
  })

  test('vantagem e desvantagem se anulam', () => {
    expect(testModeWithEffects('VANTAGEM', [{ test: 'DESVANTAGEM' }])).toBe('NORMAL')
  })

  test('sem efeitos de teste, vale o escolhido', () => {
    expect(testModeWithEffects('DESVANTAGEM', [{ test: null }])).toBe('DESVANTAGEM')
  })

  test('testEffects filtra os efeitos que mexem nos testes', () => {
    const effects = [
      { id: 'a', test: 'VANTAGEM' as const },
      { id: 'b', test: null },
    ]
    expect(testEffects(effects).map((e) => e.id)).toEqual(['a'])
  })
})

describe('formulário de efeito', () => {
  test('nome é obrigatório e tem limite', () => {
    expect(effectError(emptyEffect())).toBe('Dê um nome ao efeito')
    expect(effectError({ ...emptyEffect(), name: 'x'.repeat(EFFECT_LIMITS.name + 1) })).toMatch(/até/)
    expect(effectError({ ...emptyEffect(), name: 'Cego' })).toBeNull()
  })

  test('modificadores inteiros e dentro do limite', () => {
    expect(effectError({ ...emptyEffect(), name: 'X', maxHp: 1.5 })).toBe('Modificador de Vida inválido')
    expect(effectError({ ...emptyEffect(), name: 'X', maxSpark: 5000 })).toBe('Modificador de Centelha alto demais')
  })

  test('envio: nome aparado e sem Centelha nas criaturas', () => {
    const input = { ...emptyEffect(), name: '  Fúria ', maxSpark: 3 }
    expect(effectPayload(input, true)).toMatchObject({ name: 'Fúria', maxSpark: 3 })
    expect(effectPayload(input, false)).toMatchObject({ maxSpark: 0 })
  })

  test('resumo do que o efeito faz', () => {
    expect(effectSummary({ maxHp: 5, maxSpark: -2, test: 'DESVANTAGEM' })).toBe('Vida máx. +5 · Centelha máx. -2 · Desvantagem nos testes')
    expect(effectSummary({ maxHp: 0, maxSpark: 0, test: null })).toBe('')
  })

  test('os modelos prontos são válidos e têm nomes diferentes', () => {
    for (const preset of EFFECT_PRESETS) expect(effectError(preset)).toBeNull()
    expect(new Set(EFFECT_PRESETS.map((p) => p.name)).size).toBe(EFFECT_PRESETS.length)
  })
})

describe('hitAmount (dano/cura digitado)', () => {
  test('aceita inteiros de 1 até o limite', () => {
    expect(hitAmount(5)).toBe(5)
    expect(hitAmount('7')).toBe(7)
    expect(hitAmount(2.6)).toBe(3)
  })

  test('recusa vazio, zero, negativo e alto demais', () => {
    expect(hitAmount('')).toBeNull()
    expect(hitAmount(0)).toBeNull()
    expect(hitAmount(-3)).toBeNull()
    expect(hitAmount(EFFECT_LIMITS.amount + 1)).toBeNull()
    expect(hitAmount('abc')).toBeNull()
  })
})
