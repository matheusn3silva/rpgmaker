import { DEFAULT_SKILL_TYPE, isSkillType, SKILL_TYPES } from './skill-types'

describe('tipos de habilidade', () => {
  it('tem os 5 tipos pedidos, com Movimento', () => {
    expect(SKILL_TYPES).toEqual(['ATIVA_ACAO', 'ATIVA_MOVIMENTO', 'ATIVA_REACAO', 'ATIVA_BONUS', 'PASSIVA'])
  })

  it('reconhece só os tipos da lista', () => {
    expect(isSkillType('ATIVA_MOVIMENTO')).toBe(true)
    expect(isSkillType('PASSIVA')).toBe(true)
    expect(isSkillType('LIVRE')).toBe(false)
    expect(isSkillType(undefined)).toBe(false)
  })

  it('o padrão continua sendo Ação', () => {
    expect(DEFAULT_SKILL_TYPE).toBe('ATIVA_ACAO')
  })
})
