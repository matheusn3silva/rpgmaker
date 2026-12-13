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

/** Dica de cada botão da fileira (o "Mais" fica fora dela). */
const barLabels = (wrapper: ReturnType<typeof setup>) =>
  wrapper.get('[data-testid="panel-bar"]').findAll('button').map((b) => b.attributes('data-tip'))

describe('TablePanelBar — menus de cima', () => {
  test('só ícones: o nome fica na dica e no leitor de tela; o aberto fica marcado', () => {
    const wrapper = setup(['pieces', 'chat'], { open: 'pieces' })
    const [pieces, chat] = wrapper.get('[data-testid="panel-bar"]').findAll('button')
    expect(pieces!.text()).toBe('')
    expect(pieces!.attributes('aria-label')).toBe('Peças')
    expect(pieces!.attributes('aria-pressed')).toBe('true')
    expect(pieces!.classes()).toContain('hud-btn-on')
    expect(chat!.attributes('aria-pressed')).toBe('false')
    // As dicas abrem para baixo (a barra fica no alto da tela)
    expect(wrapper.get('nav').classes()).toContain('tips-down')
    wrapper.unmount()
  })

  test('menus do canto direito (aside) somem da fileira só no computador', () => {
    const wrapper = setup(['pieces', 'chat'], { aside: ['chat'] })
    const chat = wrapper.get('[data-testid="panel-bar"] button[aria-label="Chat"]')
    expect(chat.classes()).toContain('sm:hidden')
    expect(wrapper.get('[data-testid="panel-bar"] button[aria-label="Peças"]').classes()).not.toContain('sm:hidden')
    wrapper.unmount()
  })

  test('menus do canto (corner) nunca aparecem na fileira, nem no celular', () => {
    const wrapper = setup(['pieces', 'chat', 'table'], { aside: ['chat', 'table'], corner: ['chat'] })
    expect(wrapper.get('[data-testid="panel-bar"] button[aria-label="Chat"]').classes()).toContain('hidden')
    const table = wrapper.get('[data-testid="panel-bar"] button[aria-label="Mesa"]').classes()
    expect(table).toContain('sm:hidden')
    expect(table).not.toContain('hidden')
    wrapper.unmount()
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
    expect(wrapper.get('button[data-tip="Chat (atalho: C)"]').attributes('aria-keyshortcuts')).toBe('C')
    await wrapper.get('[data-testid="panels-more"]').trigger('click')
    expect(wrapper.get('[data-testid="kbd-table"]').text()).toBe('M')
    expect(wrapper.find('[data-testid="kbd-pieces"]').exists()).toBe(false)
    wrapper.unmount()
  })
})
