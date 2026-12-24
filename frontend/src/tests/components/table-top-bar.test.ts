// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import TableTopBar from '@/components/table/TableTopBar.vue'
import type { TablePanelId } from '@/domain/table-panels'

const panels: { value: TablePanelId; label: string; icon: 'layers' | 'message' | 'settings' | 'users' }[] = [
  { value: 'pieces', label: 'Peças', icon: 'layers' },
  { value: 'chat', label: 'Chat', icon: 'message' },
  { value: 'table', label: 'Mesa', icon: 'settings' },
]

function setup(extra: Record<string, unknown> = {}) {
  return mount(TableTopBar, {
    props: {
      name: 'Mesa de sexta',
      role: 'MESTRE',
      connected: true,
      panels,
      pinned: ['pieces', 'chat', 'table'],
      open: null,
      chatOpen: true,
      badges: {},
      ...extra,
    },
    attachTo: document.body,
  })
}

describe('TableTopBar — barra de cima da Mesa', () => {
  test('nome da mesa e papel (o Mestre em dourado); conectado, sem "Ao vivo" (tela limpa)', () => {
    const wrapper = setup()
    expect(wrapper.get('h1').text()).toBe('Mesa de sexta')
    expect(wrapper.get('[data-testid="topbar-role"]').classes()).toContain('text-master')
    expect(wrapper.text()).not.toContain('Ao vivo')
    expect(wrapper.text()).not.toContain('Conectando')
    wrapper.unmount()
  })

  test('jogador: papel sem destaque; desconectado mostra "Conectando…"', () => {
    const wrapper = setup({ role: 'JOGADOR', connected: false })
    expect(wrapper.get('[data-testid="topbar-role"]').classes()).not.toContain('text-master')
    expect(wrapper.text()).toContain('Conectando…')
    wrapper.unmount()
  })

  test('no celular, sem o nome da mesa (os menus cabem); desconectado, um ponto no menu', () => {
    expect(setup().get('[data-testid="topbar-title"]').classes()).toContain('max-sm:hidden')
    expect(setup().find('[data-testid="topbar-connecting"]').exists()).toBe(false)
    expect(setup({ connected: false }).get('[data-testid="topbar-connecting"]').classes()).toContain('sm:hidden')
  })

  test('sem as bolinhas de quem está online (ficam na Mesa, aba Jogadores)', () => {
    const wrapper = setup()
    expect(wrapper.find('[data-testid="topbar-players"]').exists()).toBe(false)
    wrapper.unmount()
  })

  test('à direita: o chat (aceso quando aberto, com as mensagens novas) e a mesa', async () => {
    const wrapper = setup({ chatOpen: true, badges: { chat: { text: '3', label: '3 mensagens novas', tone: 'danger' } }, shortcuts: { chat: 'C' } })
    const chat = wrapper.get('[data-testid="topbar-chat"]')
    expect(chat.classes()).toContain('hud-btn-on')
    expect(chat.attributes('data-tip')).toBe('Chat (atalho: C)')
    expect(chat.find('[aria-label="3 mensagens novas"]').exists()).toBe(true)

    await wrapper.get('[data-testid="topbar-table"]').trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([['table']])
    wrapper.unmount()
  })

  test('no meio, os menus; a mesa vai ao canto no computador; o chat fica no canto sempre', async () => {
    const wrapper = setup()
    const bar = wrapper.get('[data-testid="panel-bar"]')
    expect(bar.get('button[aria-label="Peças"]').classes()).not.toContain('sm:hidden')
    expect(bar.get('button[aria-label="Mesa"]').classes()).toContain('sm:hidden')
    // O chat some da fileira em todas as telas: no celular também fica no canto
    expect(bar.get('button[aria-label="Chat"]').classes()).toContain('hidden')
    expect(wrapper.get('[data-testid="topbar-chat"]').classes()).not.toContain('max-sm:hidden')
    expect(wrapper.get('[data-testid="topbar-table"]').classes()).toContain('max-sm:hidden')

    await bar.get('button[aria-label="Peças"]').trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([['pieces']])
    wrapper.unmount()
  })

  test('o botão do menu abre o menu do app', async () => {
    const wrapper = setup()
    await wrapper.get('button[aria-label="Abrir menu"]').trigger('click')
    expect(wrapper.emitted('open-menu')).toHaveLength(1)
    wrapper.unmount()
  })
})
