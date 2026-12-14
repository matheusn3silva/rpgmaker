import { describe, expect, it } from 'vitest'
import { resourceCostLabel, resourceUseProblem, skillResourceCost, skillResourcePayload, skillResources } from '@/domain/skill-resource'
import type { SheetField } from '@/types/system.types'

const FIELDS: SheetField[] = [
  { id: 'for', label: 'Força', type: 'ATRIBUTO' },
  { id: 'mana', label: 'Mana', type: 'RECURSO' },
  { id: 'pv', label: 'PV', type: 'RECURSO' },
]
const MANA = [{ id: 'mana', label: 'Mana' }]

describe('Recursos que as habilidades gastam', () => {
  it('os Recursos da ficha, menos a Vida da peça (só sem os Atributos); no RPG Maker, nenhum', () => {
    expect(skillResources(FIELDS, [], 'pv')).toEqual(MANA)
    expect(skillResources(FIELDS, ['ATRIBUTOS'], 'pv')).toEqual([...MANA, { id: 'pv', label: 'PV' }])
    expect(skillResources(FIELDS, ['ARQUETIPO', 'ATRIBUTOS'], null)).toEqual([])
    expect(skillResources(undefined, [], null)).toEqual([])
  })

  it('custo para mostrar: só com um Recurso que exista e custo > 0, e nunca na passiva', () => {
    const cost = skillResourceCost({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: 3 }, MANA)
    expect(cost).toEqual({ id: 'mana', label: 'Mana', cost: 3 })
    expect(resourceCostLabel(cost!)).toBe('3 Mana')
    expect(skillResourceCost({ type: 'PASSIVA', resourceField: 'mana', resourceCost: 3 }, MANA)).toBeNull()
    expect(skillResourceCost({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: 0 }, MANA)).toBeNull()
    expect(skillResourceCost({ type: 'ATIVA_ACAO', resourceField: 'sumiu', resourceCost: 3 }, MANA)).toBeNull()
  })

  it('falta de Recurso na mesa: mesma mensagem do servidor', () => {
    const sheet = { fields: FIELDS as never, values: { mana: { current: 1, max: 5 } }, lifeField: 'pv' }
    const skill = { type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: 2 }
    expect(resourceUseProblem(skill, sheet)).toBe('Mana insuficiente: a habilidade gasta 2 e a ficha tem 1')
    expect(resourceUseProblem({ ...skill, resourceCost: 1 }, sheet)).toBeNull()
    expect(resourceUseProblem(skill, undefined)).toBeNull()
  })

  it('o que salvar: o Recurso escolhido (custo entre 0 e 99) ou nenhum', () => {
    expect(skillResourcePayload({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: 150 }, MANA)).toEqual({ resourceField: 'mana', resourceCost: 99 })
    expect(skillResourcePayload({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: -2 }, MANA)).toEqual({ resourceField: 'mana', resourceCost: 0 })
    expect(skillResourcePayload({ type: 'PASSIVA', resourceField: 'mana', resourceCost: 2 }, MANA)).toEqual({ resourceField: null, resourceCost: 0 })
    expect(skillResourcePayload({ type: 'ATIVA_ACAO', resourceField: 'mana', resourceCost: 2 }, [])).toEqual({ resourceField: null, resourceCost: 0 })
  })
})
