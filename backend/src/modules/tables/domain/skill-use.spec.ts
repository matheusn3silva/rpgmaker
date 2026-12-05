import { damageApplies, skillDamageFormula, skillTestAttribute, skillUseError, skillUseFormula } from './skill-use'

describe('usar habilidade', () => {
  it('testa o atributo do arquétipo (o mesmo da Centelha)', () => {
    expect(skillTestAttribute('ASHEN')).toBe('strength')
    expect(skillTestAttribute('SHARD')).toBe('dexterity')
    expect(skillTestAttribute('LUMEN')).toBe('intelligence')
  })

  it('passivas não são usadas; sem Centelha suficiente, não usa', () => {
    expect(skillUseError({ type: 'PASSIVA', sparkCost: 0 }, 5)).toMatch(/passivas/)
    expect(skillUseError({ type: 'ATIVA_ACAO', sparkCost: 3 }, 2)).toBe('Centelha insuficiente')
    expect(skillUseError({ type: 'ATIVA_ACAO', sparkCost: 3 }, 3)).toBeNull()
    expect(skillUseError({ type: 'ATIVA_REACAO', sparkCost: 0 }, 0)).toBeNull()
  })

  it('aprimorada: precisa ter aprimoramento e Brasa suficiente', () => {
    const skill = { type: 'ATIVA_ACAO', sparkCost: 2, emberCost: 2, upgradeDescription: 'Dano 2d8' }
    expect(skillUseError(skill, 5, true, 2)).toBeNull()
    expect(skillUseError(skill, 5, true, 1)).toBe('Brasa insuficiente')
    expect(skillUseError(skill, 1, true, 5)).toBe('Centelha insuficiente')
    expect(skillUseError({ ...skill, upgradeDescription: '  ' }, 5, true, 5)).toBe('Esta habilidade não tem aprimoramento')
    // Sem aprimorar, a Brasa não importa
    expect(skillUseError(skill, 5, false, 0)).toBeNull()
  })

  it('aprimorada: o dano vem do aprimoramento (se tiver dado), senão da descrição', () => {
    const skill = { description: 'Dano 1d8', upgradeDescription: 'Passa a causar 2d8+2' }
    expect(skillUseFormula(skill, true)).toBe('2d8+2')
    expect(skillUseFormula(skill, false)).toBe('1d8')
    expect(skillUseFormula({ description: 'Dano 1d8', upgradeDescription: 'Atinge dois alvos' }, true)).toBe('1d8')
  })

  it('acha o dano escrito na descrição', () => {
    expect(skillDamageFormula('Cria um golpe elemental. Dano 1d8. Recebe 2 de Centelha.')).toBe('1d8')
    expect(skillDamageFormula('Causa 2d6 + 3 de dano de fogo')).toBe('2d6+3')
    expect(skillDamageFormula('Golpe de 1D10+1d4-1 no alvo')).toBe('1d10+1d4-1')
    expect(skillDamageFormula('Um d8 a mais')).toBe('d8')
  })

  it('sem dado na descrição (ou só palavras com d), não há dano', () => {
    expect(skillDamageFormula('Reduz o dano sofrido em 3.')).toBeNull()
    expect(skillDamageFormula('Move-se 2 metros de distância')).toBeNull()
    expect(skillDamageFormula('Usa o d20 do sistema')).toBe('d20')
    expect(skillDamageFormula('Ad8 não é dado')).toBeNull()
  })

  it('o dano só sai quando o teste dá certo', () => {
    expect(damageApplies('NORMAL')).toBe(true)
    expect(damageApplies('CRITICO')).toBe(true)
    expect(damageApplies('FRACASSO')).toBe(false)
    expect(damageApplies('DESASTRE')).toBe(false)
    expect(damageApplies(null)).toBe(true)
  })
})
