// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import TablePlayersTab from '@/components/table/TablePlayersTab.vue'
import type { TableMember } from '@/types/table.types'

const members: TableMember[] = [
  { userId: 1, name: 'Mestra Lia', role: 'MESTRE', isMe: true },
  { userId: 2, name: 'ana', role: 'JOGADOR', isMe: false },
]

const setup = (isMaster = true) =>
  mount(TablePlayersTab, { props: { members, tokens: [], online: [2], isMaster, inviteCode: isMaster ? 'ABCD2345' : null } })

describe('TablePlayersTab (aba Jogadores da Mesa)', () => {
  test('cada pessoa com a inicial na cor dela no chat; o Mestre tem o selo dourado', () => {
    const wrapper = setup()
    const master = wrapper.get('[data-testid="member-1"]')
    const player = wrapper.get('[data-testid="member-2"]')
    expect(master.text()).toContain('M')
    expect(player.text()).toContain('A')
    // As cores são as do chat: dourada para o Mestre, a 1ª cor de jogador para a Ana
    expect(master.html()).toContain('var(--chat-master)')
    expect(player.html()).toContain('var(--chat-1)')
    const badge = master.findAll('span').find((s) => s.text().trim() === 'Mestre')!
    expect(badge.classes()).toContain('text-master')
  })

  test('quem está na mesa agora tem a bolinha e o aviso para o leitor de tela', () => {
    const wrapper = setup()
    expect(wrapper.get('[data-testid="member-2"]').text()).toContain('(na mesa agora)')
    expect(wrapper.get('[data-testid="member-1"]').text()).not.toContain('(na mesa agora)')
  })

  test('o convite e o botão de remover só aparecem para o Mestre', () => {
    expect(setup().text()).toContain('ABCD-2345')
    expect(setup().find('button[aria-label="Remover ana da mesa"]').exists()).toBe(true)
    const player = setup(false)
    expect(player.text()).not.toContain('Convite')
    expect(player.find('button[aria-label="Remover ana da mesa"]').exists()).toBe(false)
  })
})
