// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import TablePanelBar from '@/components/table/TablePanelBar.vue'
import type { TablePanelId } from '@/domain/table-panels'

const panels: { value: TablePanelId; label: string; icon: 'layers' | 'message' | 'settings' }[] = [
  { value: 'pieces', label: 'Peças', icon: 'layers' },
  { value: 'chat', label: 'Chat', icon: 'message' },
  { value: 'table', label: 'Mesa', icon: 'settings' },
]

function setup(pinned: TablePanelId[], extra: Record<string, unknown> = {}) {
  return mount(TablePanelBar, {
    props: {
      panels,
      pinned,
      open: null,
      chatOpen: false,
      badges: {},
      'onUpdate:pinned': () => undefined,
      ...extra,
    },
    attachTo: document.body,
  })
}

const barLabels = (wrapper: ReturnType<typeof setup>) =>
  wrapper.findAll('nav > button[title]').map((b) => b.attributes('title')).filter((t) => !t!.startsWith('Mais'))

describe('TablePanelBar — menus de cima', () => {
  test('a posição vem de quem usa (canto superior direito): a raiz não tem "relative"', () => {
    const wrapper = mount(TablePanelBar, {
      props: { panels, pinned: ['chat'], open: null, chatOpen: false, badges: {} },
      attrs: { class: 'absolute top-3 right-3' },
    })
    expect(wrapper.get('nav').classes()).toContain('absolute')
    expect(wrapper.get('nav').classes()).not.toContain('relative')
  })

  test('só os fixados ficam na barra; o resto fica em "Mais"', () => {
    const wrapper = setup(['chat'])
    expect(barLabels(wrapper)).toEqual(['Chat'])
    wrapper.unmount()
  })

  test('"Mais" lista todos e o alfinete fixa ou guarda', async () => {
    const wrapper = setup(['chat'])
    await wrapper.get('[data-testid="panels-more"]').trigger('click')
    const menu = wrapper.get('[data-testid="panels-menu"]')
    expect(menu.text()).toContain('Peças')
    expect(menu.text()).toContain('Mesa')

    await menu.get('button[aria-label="Fixar Peças na barra"]').trigger('click')
    expect(wrapper.emitted('update:pinned')).toEqual([[['pieces', 'chat']]])

    await menu.get('button[aria-label="Tirar Chat da barra"]').trigger('click')
    expect(wrapper.emitted('update:pinned')![1]).toEqual([[]])
    wrapper.unmount()
  })

  test('abrir um menu guardado fecha a lista e avisa', async () => {
    const wrapper = setup(['chat'])
    await wrapper.get('[data-testid="panels-more"]').trigger('click')
    await wrapper.get('[data-testid="panels-menu"]').findAll('button[role="menuitem"]')[2]!.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([['table']])
    expect(wrapper.find('[data-testid="panels-menu"]').exists()).toBe(false)
    wrapper.unmount()
  })

  test('novidade num menu guardado acende uma bolinha no "Mais"', () => {
    const wrapper = setup(['pieces'], { badges: { chat: { text: '2', label: '2 mensagens novas', tone: 'danger' } } })
    expect(wrapper.get('[data-testid="panels-more"]').find('[aria-label="2 mensagens novas"]').exists()).toBe(true)
    wrapper.unmount()
  })

  test('mostra o atalho de cada aba: na dica do botão e na lista Mais', async () => {
    const wrapper = setup(['chat'], { shortcuts: { chat: 'C', table: 'M', pieces: null } })
    expect(barLabels(wrapper)).toEqual(['Chat (atalho: C)'])
    expect(wrapper.get('nav > button[title="Chat (atalho: C)"]').attributes('aria-keyshortcuts')).toBe('C')
    await wrapper.get('[data-testid="panels-more"]').trigger('click')
    expect(wrapper.get('[data-testid="kbd-table"]').text()).toBe('M')
    expect(wrapper.find('[data-testid="kbd-pieces"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
