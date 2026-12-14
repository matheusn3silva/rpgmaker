// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import TableSettingsPanel from '@/components/table/TableSettingsPanel.vue'
import type { TableTab } from '@/domain/table-panels'
import type { TableMember } from '@/types/table.types'

const members: TableMember[] = [
  { userId: 1, name: 'Mestra Lia', role: 'MESTRE', isMe: false },
  { userId: 2, name: 'ana', role: 'JOGADOR', isMe: true },
]

// Como jogador: a aba Mesa não busca a lista de sistemas e mundos
const setup = (tab: TableTab) =>
  mount(TableSettingsPanel, {
    props: {
      table: { name: 'Noite em Vharn', system: { id: 1, name: 'RPG Maker' }, world: null } as never,
      isMaster: false,
      saving: false,
      members,
      tokens: [],
      online: [1],
      inviteCode: null,
      tab,
    },
  })

describe('TableSettingsPanel (Mesa, com as abas Jogadores e Mesa)', () => {
  test('a aba Jogadores mostra quem está na mesa', () => {
    const wrapper = setup('players')
    expect(wrapper.find('[data-testid="table-players"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="table-tab-players"]').attributes('aria-selected')).toBe('true')
    expect(wrapper.text()).toContain('Mestra Lia')
  })

  test('trocar de aba avisa quem abriu (o painel aberto é a própria aba)', async () => {
    const wrapper = setup('table')
    expect(wrapper.find('[data-testid="table-players"]').exists()).toBe(false)
    await wrapper.get('[data-testid="table-tab-players"]').trigger('click')
    expect(wrapper.emitted('update:tab')).toEqual([['players']])
  })
})
