import { describe, expect, test } from 'vitest'
import {
  SKILL_TARGETS_MAX,
  readSkillTargeting,
  targetingError,
  targetingPayload,
  targetingSummary,
  targetsCountLabel,
  toggleTarget,
} from '@/domain/skill-targeting'
import { emptyEffect } from '@/domain/token-effects'

const stun = { ...emptyEffect(), name: 'Atordoado', icon: 'stun' as const, turns: 1, skipTurn: true }

describe('readSkillTargeting (o que vem do servidor ou do arquivo)', () => {
  test('lê o dado e o efeito, com os números nos limites', () => {
    expect(readSkillTargeting({ roll: 'DANO', effect: { name: ' Veneno ', kind: 'X', perTurn: -5000, turns: 500, icon: 'nada' } })).toEqual({
      roll: 'DANO',
      effect: { name: 'Veneno', kind: 'DEBUFF', icon: null, maxHp: 0, maxSpark: 0, test: null, perTurn: -999, turns: 99, skipTurn: false },
    })
    expect(readSkillTargeting({ roll: 'CURA' })).toEqual({ roll: 'CURA', effect: null })
  })

  test('sem alvos: nada a fazer, passiva, ou o que não é um objeto', () => {
    expect(readSkillTargeting({ roll: 'NENHUM', effect: null })).toBeNull()
    expect(readSkillTargeting({ roll: 'DANO' }, 'PASSIVA')).toBeNull()
    expect(readSkillTargeting(null)).toBeNull()
    expect(readSkillTargeting('DANO')).toBeNull()
    expect(readSkillTargeting({ roll: 'NENHUM', effect: { name: '  ' } })).toBeNull()
  })
})

describe('editor dos alvos', () => {
  test('o efeito segue as regras da aba Combate; sem dano, cura nem efeito não salva', () => {
    expect(targetingError(null)).toBeNull()
    expect(targetingError({ roll: 'DANO', effect: null })).toBeNull()
    expect(targetingError({ roll: 'NENHUM', effect: stun })).toBeNull()
    expect(targetingError({ roll: 'NENHUM', effect: null })).toBe('Escolha o que acontece nos alvos: dano, cura ou um efeito')
    expect(targetingError({ roll: 'DANO', effect: emptyEffect() })).toBe('Dê um nome ao efeito')
    // O campo de número às vezes devolve texto
    expect(targetingError({ roll: 'DANO', effect: { ...stun, turns: '0' as unknown as number } })).toMatch(/duração/)
  })

  test('payload: a passiva não leva; sem Centelha, o efeito não mexe nela; números de verdade', () => {
    expect(targetingPayload({ roll: 'DANO', effect: stun }, 'PASSIVA')).toBeNull()
    expect(targetingPayload(null, 'ATIVA_ACAO')).toBeNull()
    expect(targetingPayload(undefined, 'ATIVA_ACAO')).toBeNull()
    expect(targetingPayload({ roll: 'NENHUM', effect: null }, 'ATIVA_ACAO')).toBeNull()
    const typed = { ...stun, name: '  Preso ', maxSpark: 2, perTurn: '-3' as unknown as number }
    expect(targetingPayload({ roll: 'CURA', effect: typed }, 'ATIVA_ACAO', false)).toEqual({
      roll: 'CURA',
      effect: { ...stun, name: 'Preso', maxSpark: 0, perTurn: -3 },
    })
  })

  test('resumo no cartão da habilidade', () => {
    expect(targetingSummary({ roll: 'DANO', effect: stun })).toBe('Dano nos alvos · Atordoado: Perde a vez · 1 turno')
    expect(targetingSummary({ roll: 'CURA', effect: null })).toBe('Cura nos alvos')
    expect(targetingSummary({ roll: 'NENHUM', effect: { ...emptyEffect(), name: 'Marcado' } })).toBe('Marcado')
  })
})

describe('modo de mirar', () => {
  test('tocar escolhe ou tira a peça; não passa do máximo', () => {
    expect(toggleTarget([], 3)).toEqual([3])
    expect(toggleTarget([3, 4], 3)).toEqual([4])
    const full = Array.from({ length: SKILL_TARGETS_MAX }, (_, i) => i + 1)
    expect(toggleTarget(full, 99)).toEqual(full)
  })

  test('quantas peças', () => {
    expect(targetsCountLabel(0)).toBe('Nenhuma peça escolhida')
    expect(targetsCountLabel(1)).toBe('1 peça escolhida')
    expect(targetsCountLabel(3)).toBe('3 peças escolhidas')
  })
})
