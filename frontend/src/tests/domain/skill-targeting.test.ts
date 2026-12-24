import { describe, expect, test } from 'vitest'
import {
  SKILL_TARGETS_MAX,
  readSkillTargeting,
  skillTargetUse,
  targetingError,
  targetingPayload,
  targetingSummary,
  targetsCountLabel,
  toggleTarget,
  type SkillTargeting,
} from '@/domain/skill-targeting'
import { emptyEffect } from '@/domain/token-effects'

const stun = { ...emptyEffect(), name: 'Atordoado', icon: 'stun' as const, turns: 1, skipTurn: true }
const burn = { ...emptyEffect(), name: 'Queimando', icon: 'burn' as const, perTurn: -1, turns: 2 }

/** Alvos para os testes: sem efeito do aprimorado, a menos que venha um. */
const t = (
  roll: SkillTargeting['roll'],
  effect: SkillTargeting['effect'],
  upgradeEffect: SkillTargeting['upgradeEffect'] = null,
  damageType: SkillTargeting['damageType'] = 'SOBRENATURAL',
): SkillTargeting => ({ roll, effect, upgradeEffect, damageType })

describe('readSkillTargeting (o que vem do servidor ou do arquivo)', () => {
  test('lê o dado e o efeito, com os números nos limites', () => {
    expect(readSkillTargeting({ roll: 'DANO', effect: { name: ' Veneno ', kind: 'X', perTurn: -5000, turns: 500, icon: 'nada' } })).toEqual({
      roll: 'DANO',
      effect: { name: 'Veneno', kind: 'DEBUFF', icon: null, maxHp: 0, maxSpark: 0, test: null, perTurn: -999, turns: 99, skipTurn: false },
      upgradeEffect: null,
      damageType: 'SOBRENATURAL',
    })
    expect(readSkillTargeting({ roll: 'CURA' })).toEqual({ roll: 'CURA', effect: null, upgradeEffect: null, damageType: 'SOBRENATURAL' })
  })

  test('tipo do dano: físico ou sobrenatural (o padrão, também nas habilidades antigas); "ignora" não vale', () => {
    expect(readSkillTargeting({ roll: 'DANO', damageType: 'FISICO' })?.damageType).toBe('FISICO')
    expect(readSkillTargeting({ roll: 'DANO' })?.damageType).toBe('SOBRENATURAL')
    expect(readSkillTargeting({ roll: 'DANO', damageType: 'IGNORA' })?.damageType).toBe('SOBRENATURAL')
    expect(readSkillTargeting({ roll: 'DANO', damageType: 'FOGO' })?.damageType).toBe('SOBRENATURAL')
  })

  test('lê o efeito do aprimorado com as mesmas regras; só ele já basta para ter alvos', () => {
    expect(readSkillTargeting({ roll: 'DANO', effect: burn, upgradeEffect: { ...burn, turns: 500, skipTurn: true } })).toEqual(
      t('DANO', burn, { ...burn, turns: 99, skipTurn: true }),
    )
    expect(readSkillTargeting({ roll: 'NENHUM', upgradeEffect: stun })).toEqual(t('NENHUM', null, stun))
    expect(readSkillTargeting({ roll: 'DANO', upgradeEffect: { name: ' ' } })).toEqual(t('DANO', null))
  })

  test('sem alvos: nada a fazer, passiva, ou o que não é um objeto', () => {
    expect(readSkillTargeting({ roll: 'NENHUM', effect: null })).toBeNull()
    expect(readSkillTargeting({ roll: 'DANO' }, 'PASSIVA')).toBeNull()
    expect(readSkillTargeting(null)).toBeNull()
    expect(readSkillTargeting('DANO')).toBeNull()
    expect(readSkillTargeting({ roll: 'NENHUM', effect: { name: '  ' } })).toBeNull()
  })
})

describe('skillTargetUse (o que cada uso faz nos alvos, igual ao servidor)', () => {
  test('o uso normal põe o efeito; o aprimorado, o efeito do aprimoramento', () => {
    expect(skillTargetUse(t('DANO', burn, { ...burn, turns: 3 }), false)).toEqual({ roll: 'DANO', damageType: 'SOBRENATURAL', effect: burn })
    expect(skillTargetUse(t('DANO', burn, { ...burn, turns: 3 }), true)).toEqual({ roll: 'DANO', damageType: 'SOBRENATURAL', effect: { ...burn, turns: 3 } })
    expect(skillTargetUse(t('DANO', null, null, 'FISICO'), false)?.damageType).toBe('FISICO')
  })

  test('sem efeito próprio, o aprimorado põe o mesmo efeito', () => {
    expect(skillTargetUse(t('CURA', stun), true)).toEqual({ roll: 'CURA', damageType: 'SOBRENATURAL', effect: stun })
  })

  test('efeito só no aprimorado: o uso normal não pede alvos', () => {
    expect(skillTargetUse(t('NENHUM', null, stun), false)).toBeNull()
    expect(skillTargetUse(t('NENHUM', null, stun), true)).toEqual({ roll: 'NENHUM', damageType: 'SOBRENATURAL', effect: stun })
    expect(skillTargetUse(t('DANO', null, stun), false)).toEqual({ roll: 'DANO', damageType: 'SOBRENATURAL', effect: null })
    expect(skillTargetUse(null, true)).toBeNull()
    expect(skillTargetUse(undefined, false)).toBeNull()
  })
})

describe('editor dos alvos', () => {
  test('o efeito segue as regras da aba Combate; sem dano, cura nem efeito não salva', () => {
    expect(targetingError(null)).toBeNull()
    expect(targetingError(t('DANO', null))).toBeNull()
    expect(targetingError(t('NENHUM', stun))).toBeNull()
    expect(targetingError(t('NENHUM', null))).toBe('Escolha o que acontece nos alvos: dano, cura ou um efeito')
    expect(targetingError(t('DANO', emptyEffect()))).toBe('Dê um nome ao efeito')
    // O campo de número às vezes devolve texto
    expect(targetingError(t('DANO', { ...stun, turns: '0' as unknown as number }))).toMatch(/duração/)
  })

  test('o efeito do aprimorado também é conferido e, sozinho, basta', () => {
    expect(targetingError(t('NENHUM', null, stun))).toBeNull()
    expect(targetingError(t('DANO', stun, emptyEffect()))).toBe('Dê um nome ao efeito')
  })

  test('payload: a passiva não leva; sem Centelha, o efeito não mexe nela; números de verdade', () => {
    expect(targetingPayload(t('DANO', stun), 'PASSIVA')).toBeNull()
    expect(targetingPayload(null, 'ATIVA_ACAO')).toBeNull()
    expect(targetingPayload(undefined, 'ATIVA_ACAO')).toBeNull()
    expect(targetingPayload(t('NENHUM', null), 'ATIVA_ACAO')).toBeNull()
    const typed = { ...stun, name: '  Preso ', maxSpark: 2, perTurn: '-3' as unknown as number }
    expect(targetingPayload(t('CURA', typed), 'ATIVA_ACAO', false)).toEqual(t('CURA', { ...stun, name: 'Preso', maxSpark: 0, perTurn: -3 }))
  })

  test('payload do aprimorado: vai limpo no RPG Maker; fora dele (sem Brasa) não vai', () => {
    const typed = { ...burn, turns: '3' as unknown as number }
    expect(targetingPayload(t('DANO', burn, typed), 'ATIVA_ACAO', true)).toEqual(t('DANO', burn, { ...burn, turns: 3 }))
    expect(targetingPayload(t('DANO', burn, typed), 'ATIVA_ACAO', false)).toEqual(t('DANO', burn))
    expect(targetingPayload(t('DANO', null, null, 'FISICO'), 'ATIVA_ACAO')?.damageType).toBe('FISICO')
    expect(targetingPayload(t('NENHUM', null, stun), 'ATIVA_ACAO', false)).toBeNull()
  })

  test('resumo no cartão da habilidade', () => {
    expect(targetingSummary(t('DANO', stun))).toBe('Dano sobrenatural nos alvos · Atordoado: Perde a vez · 1 turno')
    expect(targetingSummary(t('DANO', null, null, 'FISICO'))).toBe('Dano físico nos alvos')
    expect(targetingSummary(t('CURA', null))).toBe('Cura nos alvos')
    expect(targetingSummary(t('NENHUM', { ...emptyEffect(), name: 'Marcado' }))).toBe('Marcado')
    expect(targetingSummary(t('NENHUM', null, stun))).toBe('Aprimorada: Atordoado: Perde a vez · 1 turno')
    // Na mira, só o uso escolhido
    expect(targetingSummary(skillTargetUse(t('DANO', burn, stun), true)!)).toBe('Dano sobrenatural nos alvos · Atordoado: Perde a vez · 1 turno')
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
