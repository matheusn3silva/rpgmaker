import { describe, expect, it } from 'vitest'
import { canUpgrade, skillUseProblem } from '@/domain/skill-use'

const skill = { type: 'ATIVA_ACAO' as const, sparkCost: 2, emberCost: 2, upgradeDescription: 'Dano 2d8' }

describe('usar habilidade (com e sem Brasa)', () => {
  it('normal: só a Centelha importa', () => {
    expect(skillUseProblem(skill, { spark: 2, embers: 0 })).toBeNull()
    expect(skillUseProblem(skill, { spark: 1, embers: 9 })).toBe('Centelha insuficiente')
  })

  it('aprimorada: precisa de Centelha e de Brasa', () => {
    expect(skillUseProblem(skill, { spark: 2, embers: 2 }, true)).toBeNull()
    expect(skillUseProblem(skill, { spark: 2, embers: 1 }, true)).toBe('Brasa insuficiente')
    expect(skillUseProblem(skill, { spark: 1, embers: 5 }, true)).toBe('Centelha insuficiente')
  })

  it('só aprimora quem tem texto de aprimoramento (e não é passiva)', () => {
    expect(canUpgrade(skill)).toBe(true)
    expect(canUpgrade({ ...skill, upgradeDescription: ' ' })).toBe(false)
    expect(canUpgrade({ ...skill, upgradeDescription: null })).toBe(false)
    expect(canUpgrade({ ...skill, type: 'PASSIVA' })).toBe(false)
    expect(skillUseProblem({ ...skill, upgradeDescription: null }, { spark: 9, embers: 9 }, true)).toBe('Esta habilidade não tem aprimoramento')
  })

  it('passiva nunca é usada', () => {
    expect(skillUseProblem({ ...skill, type: 'PASSIVA' }, { spark: 9, embers: 9 })).toMatch(/passivas/)
    expect(skillUseProblem({ ...skill, type: 'PASSIVA' }, { spark: null, embers: null })).toMatch(/passivas/)
  })

  it('sem Centelha (outro sistema): usa sem custo e não aprimora', () => {
    expect(skillUseProblem({ ...skill, sparkCost: 50 }, { spark: null, embers: null })).toBeNull()
    expect(skillUseProblem(skill, { spark: null, embers: null }, true)).toBe('Este sistema não tem aprimoramento com Brasa')
  })

  it('sem Centelha: confere o Recurso da ficha que a habilidade gasta', () => {
    const sheet = {
      baseParts: [],
      systemSheet: { fields: [{ id: 'mana', label: 'Mana', type: 'RECURSO' as const }], values: { mana: { current: 2, max: 10 } } },
    }
    const fireball = { ...skill, resourceField: 'mana', resourceCost: 3 }
    expect(skillUseProblem(fireball, { spark: null, embers: null }, false, sheet)).toBe('Mana insuficiente: a habilidade gasta 3 e a ficha tem 2')
    expect(skillUseProblem({ ...fireball, resourceCost: 2 }, { spark: null, embers: null }, false, sheet)).toBeNull()
    // Sem a ficha aberta, quem confere é o servidor
    expect(skillUseProblem(fireball, { spark: null, embers: null })).toBeNull()
  })
})
