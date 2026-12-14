import { describe, expect, test } from 'vitest'
import { ATTRIBUTES, categoryLabel, gradeLabel, groupByCategory, skillType, SKILL_TYPE_OPTIONS, isSkillType } from '@/domain/labels'
import type { ProficiencyCategory } from '@/types/character.types'

describe('labels do domínio', () => {
  test('categoryLabel traduz a categoria e devolve o próprio valor se desconhecida', () => {
    expect(categoryLabel('INVESTIGACAO')).toBe('Investigação')
    expect(categoryLabel('PRATICA')).toBe('Prática')
    expect(categoryLabel('OUTRA')).toBe('OUTRA')
  })

  test('groupByCategory segue a ordem oficial e omite categorias vazias', () => {
    const items: { name: string; category: ProficiencyCategory }[] = [
      { name: 'Medicina', category: 'PRATICA' },
      { name: 'Ocultismo', category: 'SOBRENATURAL' },
      { name: 'Esquivar', category: 'COMBATE' },
      { name: 'Atletismo', category: 'PRATICA' },
    ]

    const groups = groupByCategory(items, (i) => i.category)

    expect(groups.map((g) => g.category)).toEqual(['COMBATE', 'SOBRENATURAL', 'PRATICA'])
    expect(groups[2]!.label).toBe('Prática')
    expect(groups[2]!.items.map((i) => i.name)).toEqual(['Medicina', 'Atletismo'])
  })

  test('skillType devolve rótulo e tom; tipo desconhecido vira neutro', () => {
    expect(skillType('ATIVA_REACAO')).toEqual({ label: 'Reação', tone: 'danger' })
    expect(skillType('PASSIVA').label).toBe('Passiva')
    expect(skillType('X')).toEqual({ label: 'X', tone: 'neutral' })
    expect(skillType('ATIVA_MOVIMENTO').label).toBe('Movimento')
    expect(skillType('ATIVA_BONUS').label).toBe('Ação bônus')
  })

  test('opções do tipo da habilidade, na ordem pedida pelo autor', () => {
    expect(SKILL_TYPE_OPTIONS.map((o) => o.label)).toEqual(['Ativa (ação)', 'Ativa (movimento)', 'Ativa (reação)', 'Ativa (ação bônus)', 'Passiva'])
    expect(isSkillType('ATIVA_MOVIMENTO')).toBe(true)
    expect(isSkillType('LIVRE')).toBe(false)
  })

  test('o nível do personagem se chama Grau', () => {
    expect(gradeLabel(0)).toBe('Grau 0')
  })

  test('lista os 8 atributos com as siglas da ficha', () => {
    expect(ATTRIBUTES.map((a) => a.abbr)).toEqual(['FOR', 'DES', 'CON', 'INT', 'EDU', 'PRE', 'TAM', 'POD'])
  })
})
