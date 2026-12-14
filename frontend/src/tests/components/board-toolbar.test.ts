// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import BoardToolbar from '@/components/table/BoardToolbar.vue'
import type { BoardTool } from '@/components/table/TableCanvas.vue'

function setup(tool: BoardTool, extra: Record<string, unknown> = {}) {
  return mount(BoardToolbar, {
    props: {
      tool,
      shape: 'free',
      color: '#000',
      width: 0.1,
      isMaster: true,
      zoomPercent: 100,
      background: null,
      showGrid: true,
      mapBusy: false,
      fogEnabled: true,
      wallCount: 2,
      'onUpdate:tool': () => undefined,
      ...extra,
    },
  })
}

const mainTools = (wrapper: ReturnType<typeof setup>) =>
  wrapper.get('[role="toolbar"]').findAll('button[aria-pressed]').map((b) => b.attributes('aria-label'))

describe('BoardToolbar — ferramentas agrupadas', () => {
  test('a barra não tem mais Borracha nem Paredes soltas', () => {
    const labels = mainTools(setup('move'))
    expect(labels).toEqual(['Mover', 'Desenhar', 'Régua', 'Mapa', 'Névoa'])
  })

  test('sem Dados na barra (os dados ficam no chat) e, no celular, uma linha só', () => {
    const wrapper = setup('move')
    expect(wrapper.find('button[aria-label="Dados"]').exists()).toBe(false)
    const bar = wrapper.get('[data-testid="board-toolbar"]')
    expect(bar.classes()).not.toContain('flex-wrap')
    expect(bar.classes()).toContain('max-sm:overflow-x-auto')
    expect(bar.classes()).toContain('sm:flex-wrap')
  })

  test('a Borracha fica nas opções de Desenhar (e Desenhar continua aceso com ela)', async () => {
    const wrapper = setup('erase')
    expect(wrapper.get('[role="toolbar"] button[aria-label="Desenhar"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-testid="tool-erase"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.text()).toContain('Toque ou passe por cima de um desenho para apagar.')

    await wrapper.get('[role="group"] button[data-tip="Desenhar no tabuleiro"]').trigger('click')
    expect(wrapper.emitted('update:tool')).toEqual([['draw']])
  })

  test('as Paredes ficam nas opções de Névoa, com "Ver como jogador"', async () => {
    const wrapper = setup('walls')
    expect(wrapper.get('[role="toolbar"] button[aria-label="Névoa"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-testid="wall-count"]').text()).toBe('2 paredes')

    await wrapper.get('[data-testid="fog-preview"]').trigger('click')
    expect(wrapper.emitted('update:fogPreview')).toEqual([[true]])
  })

  test('"Ver como jogador" desligado sem névoa', () => {
    const wrapper = setup('fog', { fogEnabled: false })
    expect(wrapper.get('[data-testid="fog-preview"]').attributes('disabled')).toBeDefined()
  })

  test('o jogador não vê Mapa, Névoa nem Limpar tudo', () => {
    const wrapper = setup('draw', { isMaster: false })
    expect(mainTools(wrapper)).toEqual(['Mover', 'Desenhar', 'Régua'])
    expect(wrapper.find('button[aria-label="Limpar desenhos"]').exists()).toBe(false)
  })
})
