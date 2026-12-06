// @vitest-environment jsdom
import { describe, expect, test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import SheetPanel from '@/components/table/SheetPanel.vue'
import type { TableSheet } from '@/types/play.types'
import type { BoardToken } from '@/types/table.types'

vi.mock('@/api/proficiencies.api', () => ({ proficienciesApi: { getAll: vi.fn() } }))

const token: BoardToken = {
  id: 4,
  sceneId: 1,
  x: 0,
  y: 0,
  ownerId: 2,
  name: 'Iris',
  hp: 8,
  maxHp: 10,
  spark: 3,
  maxSpark: 5,
  embers: 1,
  maxEmbers: 1,
  character: null,
  creature: null,
  pulses: null,
  emberPulses: null,
  size: 1,
  dead: false,
  clone: false,
  vision: null,
  shield: 0,
  effects: [],
}

function sheet(systemSheet?: TableSheet['systemSheet']): TableSheet {
  return {
    tokenId: 4,
    characterId: 9,
    name: 'Iris',
    kind: 'PERSONAGEM',
    npc: null,
    level: 0,
    photoUrl: null,
    className: 'Lumen',
    archetype: 'LUMEN',
    attributes: null,
    status: null,
    derived: null,
    proficiencies: [],
    skills: [],
    macros: [],
    inventory: '',
    systemSheet,
  }
}

const SYSTEM_SHEET = {
  fields: [
    { id: 'fur', label: 'Furtividade', type: 'PERICIA' as const },
    { id: 'san', label: 'Sanidade', type: 'RECURSO' as const },
    { id: 'def', label: 'Defesa', type: 'NUMERO' as const },
    { id: 'ant', label: 'Antecedente', type: 'TEXTO' as const },
  ],
  values: { fur: 45, san: { current: 40, max: 50 }, def: 12 },
}

function mountPanel(s: TableSheet) {
  return mount(SheetPanel, {
    props: { options: [token], token, sheet: s, loading: false, rolling: false, testRule: 'D100_ABAIXO', tokenId: 4 },
  })
}

describe('SheetPanel — ficha do sistema', () => {
  test('sem campos próprios, a seção não aparece', () => {
    expect(mountPanel(sheet()).find('[data-testid="system-sheet"]').exists()).toBe(false)
    expect(mountPanel(sheet({ fields: [], values: {} })).find('[data-testid="system-sheet"]').exists()).toBe(false)
  })

  test('mostra os grupos com os valores', () => {
    const section = mountPanel(sheet(SYSTEM_SHEET)).get('[data-testid="system-sheet"]')
    const text = section.text()
    expect(text).toContain('Perícias')
    expect(text).toContain('Furtividade')
    expect(text).toContain('45')
    expect(text).toContain('40 / 50')
    expect(text).toContain('Defesa')
    expect(text).toContain('12')
    expect(text).toContain('Antecedente')
    expect(text).toContain('—')
  })

  test('tocar numa perícia do sistema rola o teste com o modo escolhido (e volta para Normal)', async () => {
    const wrapper = mountPanel(sheet(SYSTEM_SHEET))
    await wrapper.get('[role="radio"][aria-checked="false"]').trigger('click') // Vantagem
    const button = wrapper.findAll('[data-testid="system-sheet"] button').find((b) => b.text().includes('Furtividade'))!
    await button.trigger('click')
    await button.trigger('click')
    expect(wrapper.emitted('roll-field')).toEqual([
      ['fur', 'VANTAGEM'],
      ['fur', 'NORMAL'],
    ])
  })

  test('− e + no recurso avisam o novo valor', async () => {
    const wrapper = mountPanel(sheet(SYSTEM_SHEET))
    await wrapper.get('[aria-label="Diminuir Sanidade"]').trigger('click')
    await wrapper.get('[aria-label="Aumentar Sanidade"]').trigger('click')
    expect(wrapper.emitted('sheet-resource')).toEqual([
      ['san', 39],
      ['san', 41],
    ])
  })
})
