import { describe, expect, test } from 'vitest'
import { DAMAGE_TYPE_INFO, DAMAGE_TYPES, damageAfterDefense, DEFAULT_DAMAGE_TYPE, DEFAULT_SKILL_DAMAGE_TYPE, isSkillDamageType, SKILL_DAMAGE_TYPES } from '@/domain/damage-defense'

describe('damage-defense (espelho do servidor)', () => {
  test('a cada 3 pontos de Defesa, 1 de dano a menos; nunca negativo', () => {
    expect(damageAfterDefense(8, 9)).toBe(5)
    expect(damageAfterDefense(8, 4)).toBe(7)
    expect(damageAfterDefense(8, 2)).toBe(8)
    expect(damageAfterDefense(2, 30)).toBe(0)
    expect(damageAfterDefense(8, null)).toBe(8)
  })

  test('tipos: o dano à mão escolhe entre os três (Física por padrão); as habilidades, entre dois (Sobrenatural)', () => {
    expect(DAMAGE_TYPES).toEqual(['FISICO', 'SOBRENATURAL', 'IGNORA'])
    expect(SKILL_DAMAGE_TYPES).toEqual(['FISICO', 'SOBRENATURAL'])
    expect(DEFAULT_DAMAGE_TYPE).toBe('FISICO')
    expect(DEFAULT_SKILL_DAMAGE_TYPE).toBe('SOBRENATURAL')
    expect(isSkillDamageType('FISICO')).toBe(true)
    expect(isSkillDamageType('IGNORA')).toBe(false)
    expect(isSkillDamageType(undefined)).toBe(false)
  })

  test('os nomes na tela', () => {
    expect(DAMAGE_TYPES.map((t) => DAMAGE_TYPE_INFO[t].short)).toEqual(['Física', 'Sobren.', 'Ignora'])
    expect(DAMAGE_TYPE_INFO.FISICO.damage).toBe('Dano físico')
    expect(DAMAGE_TYPE_INFO.SOBRENATURAL.damage).toBe('Dano sobrenatural')
  })
})
