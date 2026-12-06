// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import ScenesPanel from '@/components/table/ScenesPanel.vue'
import type { SceneSummary } from '@/types/table.types'

const players = [
  { userId: 2, name: 'Ana' },
  { userId: 3, name: 'Bruno' },
]
const scenes: SceneSummary[] = [
  { id: 1, name: 'Taverna', active: true, tokenCount: 2, playerIds: [2, 3] },
  { id: 2, name: 'Cripta', active: false, tokenCount: 1, playerIds: [] },
]

const setup = (list = scenes) => mount(ScenesPanel, { props: { scenes: list, viewingId: 1, busy: false, players } })

describe('ScenesPanel', () => {
  test('mostra a principal e quem está em cada cena', () => {
    const wrapper = setup()
    expect(wrapper.get('[data-testid="scene-1"]').text()).toContain('Principal')
    expect(wrapper.get('[data-testid="scene-players-1"]').text()).toContain('Ana')
    expect(wrapper.get('[data-testid="scene-players-1"]').text()).toContain('Bruno')
    expect(wrapper.get('[data-testid="scene-players-2"]').text()).toContain('Nenhum jogador aqui')
    // Não existe mais a opção de levar as peças junto
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false)
  })

  test('"Levar jogadores" escolhe quem vai para a cena', async () => {
    const wrapper = setup()
    expect(wrapper.find('[data-testid="scene-take-1"]').exists()).toBe(false) // todos já estão na principal
    await wrapper.get('[data-testid="scene-take-2"]').trigger('click')
    const form = wrapper.get('[data-testid="scene-choose-2"]')
    expect(form.text()).toContain('(em Taverna)')
    await form.findAll('input[type="checkbox"]')[1]!.setValue(true)
    await form.trigger('submit')
    expect(wrapper.emitted('assign')).toEqual([[2, [3]]])
    expect(wrapper.find('[data-testid="scene-choose-2"]').exists()).toBe(false)
  })

  test('"Mostrar a todos" aparece em outra cena ou quando falta alguém na principal', async () => {
    const all = setup()
    const showButtons = (w: ReturnType<typeof setup>, id: number) =>
      w.get(`[data-testid="scene-${id}"]`).findAll('button').filter((b) => b.text() === 'Mostrar a todos')
    expect(showButtons(all, 1)).toHaveLength(0)
    expect(showButtons(all, 2)).toHaveLength(1)
    await showButtons(all, 2)[0]!.trigger('click')
    expect(all.emitted('activate')).toEqual([[2]])

    const split = setup([
      { ...scenes[0]!, playerIds: [2] },
      { ...scenes[1]!, playerIds: [3] },
    ])
    expect(showButtons(split, 1)).toHaveLength(1)
  })
})
