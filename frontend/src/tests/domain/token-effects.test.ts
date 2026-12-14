import { describe, expect, it, test } from 'vitest'
import {
  EFFECT_LIMITS,
  EFFECT_PRESETS,
  effectError,
  effectAriaLabel,
  effectDetails,
  effectIconName,
  effectPayload,
  effectSummary,
  effectTooltip,
  emptyEffect,
  perTurnBadge,
  pickPreset,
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

  test('os efeitos prontos são só ícone, nome e tipo; ids e nomes diferentes', () => {
    for (const p of EFFECT_PRESETS) {
      expect(Object.keys(p).sort()).toEqual(['icon', 'id', 'kind', 'name'])
      expect(effectError(pickPreset(emptyEffect(), p.id))).toBeNull()
    }
    expect(new Set(EFFECT_PRESETS.map((p) => p.name)).size).toBe(EFFECT_PRESETS.length)
    expect(new Set(EFFECT_PRESETS.map((p) => p.id)).size).toBe(EFFECT_PRESETS.length)
  })

  test('escolher um ícone traz o nome e o tipo; sem números prontos', () => {
    const bleed = pickPreset(emptyEffect(), 'bleed')
    expect(bleed).toEqual({ ...emptyEffect(), icon: 'bleed', name: 'Sangrando', kind: 'DEBUFF' })
    // Trocar de ícone troca o nome sugerido; tocar no mesmo de novo tira o ícone
    expect(pickPreset(bleed, 'regen')).toMatchObject({ icon: 'regen', name: 'Regenerando', kind: 'BUFF' })
    expect(pickPreset(bleed, 'bleed')).toMatchObject({ icon: null, name: 'Sangrando' })
    // Nome escrito à mão fica: só o ícone muda
    expect(pickPreset({ ...bleed, name: 'Corte fundo' }, 'burn')).toMatchObject({ icon: 'burn', name: 'Corte fundo', kind: 'DEBUFF' })
    expect(effectIconName('bleed')).toBe('droplet')
    expect(effectIconName(null)).toBeNull()
  })

  test('dica do ícone e selo do dano/cura por turno', () => {
    expect(effectTooltip({ name: 'Sangrando', turns: 3 })).toBe('Sangrando - 3 turnos')
    expect(effectTooltip({ name: 'Caído', turns: null })).toBe('Caído')
    expect(perTurnBadge(-3)).toBe('−3')
    expect(perTurnBadge(2)).toBe('+2')
    expect(perTurnBadge(0)).toBeNull()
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

describe('efeitos por turno (formulário e resumo)', () => {
  it('os detalhes começam pelo dano/cura por turno e a duração', () => {
    expect(effectDetails({ maxHp: 5, maxSpark: 0, test: 'VANTAGEM', perTurn: -2, turns: 3 })).toEqual([
      '2 de dano por turno',
      '3 turnos',
      'Vida máx. +5',
      'Vantagem nos testes',
    ])
  })

  it('o resumo mostra o dano/cura por turno e a duração', () => {
    expect(effectSummary({ maxHp: 0, maxSpark: 0, test: null, perTurn: -2, turns: 3 })).toBe('2 de dano por turno · 3 turnos')
    expect(effectSummary({ maxHp: 0, maxSpark: 0, test: null, perTurn: 1, turns: 1 })).toBe('1 de cura por turno · 1 turno')
  })

  it('valida o dano por turno e a duração', () => {
    const base = { ...emptyEffect(), name: 'Veneno', perTurn: -2, turns: 3 }
    expect(effectError(base)).toBeNull()
    expect(effectError({ ...base, perTurn: -1000 })).toBe('Dano/cura por turno alto demais')
    expect(effectError({ ...base, turns: 0 })).toMatch(/duração/)
    expect(effectError({ ...base, turns: null })).toBeNull()
  })

  it('"Perde a vez" vem primeiro nos detalhes e entra no texto do leitor de tela', () => {
    expect(emptyEffect().skipTurn).toBe(false)
    expect(effectDetails({ maxHp: 0, maxSpark: 0, test: null, perTurn: -2, turns: 1, skipTurn: true })).toEqual([
      'Perde a vez',
      '2 de dano por turno',
      '1 turno',
    ])
    expect(effectAriaLabel({ name: 'Atordoado', turns: 1, perTurn: 0, skipTurn: true })).toBe('Atordoado - 1 turno, perde a vez')
    expect(effectAriaLabel({ name: 'Veneno', turns: null, perTurn: -2, skipTurn: false })).toBe('Veneno, 2 de dano por turno')
    expect(effectAriaLabel({ name: 'Caído', turns: null, perTurn: 0, skipTurn: false })).toBe('Caído')
  })

})
