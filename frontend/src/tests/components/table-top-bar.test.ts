// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import TableTopBar from '@/components/table/TableTopBar.vue'
import type { TablePanelId } from '@/domain/table-panels'
import type { TableMember } from '@/types/table.types'

const panels: { value: TablePanelId; label: string; icon: 'layers' | 'message' | 'settings' | 'users' }[] = [
  { value: 'pieces', label: 'Peças', icon: 'layers' },
  { value: 'chat', label: 'Chat', icon: 'message' },
  { value: 'players', label: 'Jogadores', icon: 'users' },
  { value: 'table', label: 'Mesa', icon: 'settings' },
]
const members: TableMember[] = [
  { userId: 1, name: 'Ana', role: 'MESTRE', isMe: true },
  { userId: 2, name: 'Bruno', role: 'JOGADOR', isMe: false },
  { userId: 3, name: 'Caio', role: 'JOGADOR', isMe: false },
]

function setup(extra: Record<string, unknown> = {}) {
  return mount(TableTopBar, {
    props: {
      name: 'Mesa de sexta',
      role: 'MESTRE',
      connected: true,
      panels,
      pinned: ['pieces', 'chat', 'players', 'table'],
      open: null,
      chatOpen: true,
      badges: {},
      members,
      online: [1, 3],
      ...extra,
    },
    attachTo: document.body,
  })
}

describe('TableTopBar — barra de cima da Mesa', () => {
  test('nome da mesa, papel (o Mestre em dourado) e "Ao vivo"', () => {
    const wrapper = setup()
    expect(wrapper.get('h1').text()).toBe('Mesa de sexta')
    expect(wrapper.get('[data-testid="topbar-role"]').classes()).toContain('text-master')
    expect(wrapper.text()).toContain('Ao vivo')
    wrapper.unmount()
  })

  test('jogador: papel sem destaque; desconectado mostra "Conectando…"', () => {
    const wrapper = setup({ role: 'JOGADOR', connected: false })
    expect(wrapper.get('[data-testid="topbar-role"]').classes()).not.toContain('text-master')
    expect(wrapper.text()).toContain('Conectando…')
    wrapper.unmount()
  })

  test('à direita: quem está na mesa agora (bolinhas com a inicial) abre Jogadores', async () => {
    const wrapper = setup()
    const players = wrapper.get('[data-testid="topbar-players"]')
    expect(players.text().replace(/\s+/g, '')).toBe('AC')
    expect(players.attributes('aria-label')).toBe('Jogadores: 2 pessoas na mesa agora')
    await players.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([['players']])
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

  test('no meio, os menus; jogadores e mesa vão ao canto no computador; o chat fica no canto sempre', async () => {
    const wrapper = setup()
    const bar = wrapper.get('[data-testid="panel-bar"]')
    expect(bar.get('button[aria-label="Peças"]').classes()).not.toContain('sm:hidden')
    for (const label of ['Jogadores', 'Mesa']) expect(bar.get(`button[aria-label="${label}"]`).classes()).toContain('sm:hidden')
    // O chat some da fileira em todas as telas: no celular também fica no canto
    expect(bar.get('button[aria-label="Chat"]').classes()).toContain('hidden')
    expect(wrapper.get('[data-testid="topbar-chat"]').classes()).not.toContain('max-sm:hidden')
    expect(wrapper.get('[data-testid="topbar-players"]').classes()).toContain('max-sm:hidden')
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
