import type { SheetField } from './sheet-template'
import {
  normalizeSkillResource,
  resourceShortage,
  SKILL_RESOURCE_COST_MAX,
  skillResourceFields,
  skillResourceUse,
  systemSkillResources,
} from './skill-resource'

const FIELDS: SheetField[] = [
  { id: 'for', label: 'Força', type: 'ATRIBUTO' },
  { id: 'mana', label: 'Mana', type: 'RECURSO' },
  { id: 'pv', label: 'PV', type: 'RECURSO' },
  { id: 'def', label: 'Defesa', type: 'NUMERO' },
]
const RESOURCES = skillResourceFields(FIELDS, 'pv')

describe('skillResourceFields', () => {
  it('só os Recursos, menos o que é a Vida da peça', () => {
    expect(RESOURCES.map((f) => f.id)).toEqual(['mana'])
    expect(skillResourceFields(FIELDS, null).map((f) => f.id)).toEqual(['mana', 'pv'])
  })
})

describe('systemSkillResources', () => {
  it('RPG Maker (com o Arquétipo): sem Recurso, as habilidades usam Centelha e Brasa', () => {
    expect(systemSkillResources({ baseParts: ['ARQUETIPO', 'ATRIBUTOS'], sheetFields: FIELDS, lifeField: null })).toBeNull()
  })

  it('outros sistemas: os Recursos da ficha, menos a Vida (que só vale sem os Atributos)', () => {
    expect(systemSkillResources({ baseParts: [], sheetFields: FIELDS, lifeField: 'pv' })?.map((f) => f.id)).toEqual(['mana'])
    expect(systemSkillResources({ baseParts: ['ATRIBUTOS'], sheetFields: FIELDS, lifeField: 'pv' })?.map((f) => f.id)).toEqual(['mana', 'pv'])
    expect(systemSkillResources({ baseParts: [], sheetFields: null, lifeField: null })).toEqual([])
  })
})

describe('normalizeSkillResource', () => {
  it('guarda o Recurso e o custo escolhidos', () => {
    expect(normalizeSkillResource({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: 3 }, RESOURCES)).toEqual({
      ok: true,
      value: { resourceField: 'mana', resourceCost: 3 },
    })
  })

  it('RPG Maker (Centelha e Brasa), passiva ou sem Recurso: não gasta nada', () => {
    const none = { ok: true, value: { resourceField: null, resourceCost: 0 } }
    expect(normalizeSkillResource({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: 3 }, null)).toEqual(none)
    expect(normalizeSkillResource({ type: 'PASSIVA', resourceField: 'mana', resourceCost: 3 }, RESOURCES)).toEqual(none)
    expect(normalizeSkillResource({ type: 'ATIVA_ACAO', resourceField: '', resourceCost: 3 }, RESOURCES)).toEqual(none)
    expect(normalizeSkillResource({ type: 'ATIVA_ACAO' }, RESOURCES)).toEqual(none)
  })

  it('Recurso que não está na ficha (ou é a Vida) é recusado', () => {
    expect(normalizeSkillResource({ type: 'ATIVA_ACAO', resourceField: 'pv', resourceCost: 1 }, RESOURCES)).toEqual({
      ok: false,
      error: 'Escolha um Recurso da ficha do sistema',
    })
    expect(normalizeSkillResource({ type: 'ATIVA_ACAO', resourceField: 'for', resourceCost: 1 }, RESOURCES).ok).toBe(false)
  })

  it('custo entre 0 e 99', () => {
    expect(normalizeSkillResource({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: -1 }, RESOURCES).ok).toBe(false)
    expect(normalizeSkillResource({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: SKILL_RESOURCE_COST_MAX + 1 }, RESOURCES).ok).toBe(false)
    expect(normalizeSkillResource({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: 2.7 }, RESOURCES)).toEqual({
      ok: true,
      value: { resourceField: 'mana', resourceCost: 2 },
    })
  })
})

describe('skillResourceUse', () => {
  it('o Recurso e o custo da habilidade', () => {
    expect(skillResourceUse({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: 2 }, RESOURCES)).toEqual({ field: FIELDS[1], cost: 2 })
  })

  it('nada a gastar: sem Recurso, custo 0, passiva ou Recurso que saiu da ficha', () => {
    expect(skillResourceUse({ type: 'ATIVA_ACAO', resourceField: null, resourceCost: 0 }, RESOURCES)).toBeNull()
    expect(skillResourceUse({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: 0 }, RESOURCES)).toBeNull()
    expect(skillResourceUse({ type: 'PASSIVA', resourceField: 'mana', resourceCost: 2 }, RESOURCES)).toBeNull()
    expect(skillResourceUse({ type: 'ATIVA_ACAO', resourceField: 'sumiu', resourceCost: 2 }, RESOURCES)).toBeNull()
  })
})

describe('resourceShortage', () => {
  it('avisa quando o atual não paga o custo', () => {
    expect(resourceShortage('Mana', 3, { current: 2, max: 10 })).toBe('Mana insuficiente: a habilidade gasta 3 e a ficha tem 2')
    expect(resourceShortage('Mana', 3, null)).toBe('Mana insuficiente: a habilidade gasta 3 e a ficha tem 0')
    expect(resourceShortage('Mana', 3, { current: 3, max: 10 })).toBeNull()
  })
})
