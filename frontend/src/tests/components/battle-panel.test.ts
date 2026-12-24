import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import BattlePanel from '@/components/table/BattlePanel.vue'
import BattleBar from '@/components/table/BattleBar.vue'
import type { BoardCombat, BoardToken, TableMember } from '@/types/table.types'

const token = (id: number, name: string, over: Partial<BoardToken> = {}) => ({ id, name, ownerId: 1, dead: false, character: null, ...over }) as BoardToken
/** Iris é do jogador 7; Lobo e Corvo, do Mestre (1). */
const tokens = [token(1, 'Iris', { ownerId: 7 }), token(2, 'Lobo'), token(3, 'Corvo', { dead: true })]
const members: TableMember[] = [
  { userId: 1, name: 'Ana', role: 'MESTRE', isMe: true },
  { userId: 7, name: 'Bruno', role: 'JOGADOR', isMe: false },
]
const combat: BoardCombat = {
  round: 1,
  turn: 0,
  rolling: false,
  currentTokenId: 1,
  entries: [
    { tokenId: 1, rolled: true, roll: { natural: 17, total: 17, outcome: 'BOM' } },
    { tokenId: 2, rolled: true, roll: { natural: 12, total: 12, outcome: 'NORMAL' } },
  ],
}
const rolling: BoardCombat = {
  round: 0,
  turn: 0,
  rolling: true,
  currentTokenId: null,
  entries: [
    { tokenId: 1, rolled: false, roll: null },
    { tokenId: 2, rolled: true, roll: { natural: 9, total: 9, outcome: 'FRACASSO' } },
  ],
}

function mountPanel(props: Partial<{ combat: BoardCombat | null; isMaster: boolean; canEnd: boolean; myId: number; tokens: BoardToken[] }> = {}) {
  return mount(BattlePanel, {
    props: { combat, tokens, isMaster: true, canEnd: true, myId: 1, testRule: 'D20_TABELA' as const, members, ...props },
    global: { stubs: { Teleport: true } },
  })
}

describe('BattlePanel — cores da fila', () => {
  test('personagem na cor do jogador com o nome dele; criatura vermelha; NPC laranja', () => {
    const iris = token(1, 'Iris', { ownerId: 7, character: { id: 9 } as BoardToken['character'] })
    const rhys = token(2, 'Capitão Rhys', { npc: { id: 3, imageUrl: null } as BoardToken['npc'] })
    const wrapper = mountPanel({ tokens: [iris, rhys] })
    const rows = wrapper.findAll('[data-testid="combatant"]')
    expect(rows.map((r) => r.get('[data-testid="combatant-who"]').text())).toEqual(['Bruno', 'NPC'])
    expect(rows.map((r) => r.attributes('style'))).toEqual([
      expect.stringContaining('var(--chat-1)'),
      expect.stringContaining('var(--c-ember)'),
    ])
    const lobo = mountPanel({ tokens: [token(1, 'Lobo')] }).get('[data-testid="combatant"]')
    expect(lobo.get('[data-testid="combatant-who"]').text()).toBe('Criatura')
    expect(lobo.attributes('style')).toContain('var(--c-danger)')
  })
})

describe('BattlePanel', () => {
  test('sem batalha: o Mestre marca quem entra (as vivas) e pede a iniciativa', async () => {
    const wrapper = mountPanel({ combat: null })
    const boxes = wrapper.findAll('input[type="checkbox"]')
    expect(boxes.map((b) => (b.element as HTMLInputElement).checked)).toEqual([true, true, false])
    // A explicação fica no (i) do cabeçalho (interface limpa, pedido do autor em 2026-12-14)
    expect(wrapper.text()).not.toContain('A iniciativa é um teste')
    expect(wrapper.text()).not.toContain('a próxima rodada começa sozinha')
    await wrapper.get('[data-testid="panel-tips-toggle"]').trigger('click')
    expect(wrapper.get('[data-testid="panel-tips"]').text()).toContain('A iniciativa é um teste')
    await wrapper.findAll('button').find((b) => b.text().includes('Rolar iniciativa'))!.trigger('click')
    expect(wrapper.emitted('start')).toEqual([[[1, 2]]])
  })

  test('sem batalha, o jogador só lê o aviso', () => {
    const wrapper = mountPanel({ combat: null, isMaster: false, myId: 7 })
    expect(wrapper.text()).toContain('Nenhuma batalha agora')
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false)
  })

  test('mostra a rodada, a fila com o resultado da iniciativa e quem está na vez', () => {
    const wrapper = mountPanel()
    expect(wrapper.find('[data-testid="battle-round"]').text()).toBe('Rodada 1')
    const rows = wrapper.findAll('[data-testid="combatant"]')
    expect(rows.map((r) => r.text().includes('Na vez'))).toEqual([true, false])
    expect(rows[0]!.attributes('aria-current')).toBe('step')
    expect(wrapper.findAll('[data-testid="initiative-result"]').map((r) => r.text())).toEqual(['Bom · 17', 'Normal · 12'])
    expect(wrapper.find('input[type="number"]').exists()).toBe(false)
  })

  test('rolando: o Mestre rola por qualquer peça ou define a ordem agora; não dá para reordenar', async () => {
    const wrapper = mountPanel({ combat: rolling, canEnd: false })
    expect(wrapper.find('[data-testid="battle-round"]').text()).toBe('Rolando a iniciativa')
    expect(wrapper.text()).not.toContain('Passar rodada')
    expect(wrapper.find('button[aria-label="Subir Lobo na fila"]').exists()).toBe(false)
    await wrapper.find('[data-testid="roll-initiative"]').trigger('click')
    expect(wrapper.emitted('roll')).toEqual([[[1]]])
    await wrapper.find('[data-testid="finish-initiative"]').trigger('click')
    expect(wrapper.emitted('finish')).toHaveLength(1)
  })

  test('rolando: o jogador rola só a sua; a dos outros aparece "Esperando…"', async () => {
    const mine = mountPanel({ combat: rolling, isMaster: false, canEnd: false, myId: 7 })
    expect(mine.find('[data-testid="finish-initiative"]').exists()).toBe(false)
    await mine.find('[data-testid="roll-initiative"]').trigger('click')
    expect(mine.emitted('roll')).toEqual([[[1]]])

    const other = mountPanel({ combat: rolling, isMaster: false, canEnd: false, myId: 8 })
    expect(other.find('[data-testid="roll-initiative"]').exists()).toBe(false)
    expect(other.text()).toContain('Esperando…')
  })

  test('o Mestre reordena, põe e tira peças', async () => {
    const wrapper = mountPanel()
    await wrapper.find('button[aria-label="Subir Lobo na fila"]').trigger('click')
    expect(wrapper.emitted('move')).toEqual([[2, 0]])
    expect(wrapper.find('button[aria-label="Subir Iris na fila"]').attributes('disabled')).toBeDefined()

    const select = wrapper.find('select[aria-label="Peça para pôr na batalha"]')
    ;(select.element as HTMLSelectElement).selectedIndex = 1
    await select.trigger('change')
    await wrapper.findAll('button').find((b) => b.text() === 'Pôr')!.trigger('click')
    expect(wrapper.emitted('add')).toEqual([[3]])

    await wrapper.find('button[aria-label="Tirar Iris da batalha"]').trigger('click')
    expect(wrapper.emitted('remove')).toEqual([[1]])
  })

  test('finalizar ação (quem está na vez) e os botões do Mestre', async () => {
    const wrapper = mountPanel()
    await wrapper.findAll('button').find((b) => b.text().includes('Finalizar ação'))!.trigger('click')
    await wrapper.findAll('button').find((b) => b.text() === 'Passar rodada')!.trigger('click')
    await wrapper.findAll('button').find((b) => b.text() === 'Finalizar batalha')!.trigger('click')
    expect(wrapper.emitted('end-turn')).toHaveLength(1)
    expect(wrapper.emitted('next-round')).toHaveLength(1)
    expect(wrapper.emitted('end-battle')).toHaveLength(1)
  })

  test('o jogador fora da vez não vê os controles', () => {
    const wrapper = mountPanel({ isMaster: false, canEnd: false, myId: 7 })
    expect(wrapper.text()).not.toContain('Finalizar ação')
    expect(wrapper.text()).not.toContain('Passar rodada')
    expect(wrapper.find('button[aria-label="Subir Lobo na fila"]').exists()).toBe(false)
  })
})

describe('BattleBar', () => {
  test('o pedido de rolagem aparece sozinho para quem tem peça para rolar', async () => {
    const bar = mount(BattleBar, { props: { combat: rolling, tokens, canEnd: false, myId: 7 } })
    expect(bar.text()).toContain('Iniciativa: 1 de 2 rolaram')
    await bar.find('[data-testid="bar-roll-initiative"]').trigger('click')
    expect(bar.emitted('roll')).toEqual([[[1]]])

    const master = mount(BattleBar, { props: { combat: rolling, tokens, canEnd: false, myId: 1 } })
    expect(master.find('[data-testid="bar-roll-initiative"]').exists()).toBe(false) // o Lobo já rolou
  })

  test('com a batalha andando, só a rodada (a vez fica na dica) e o Finalizar ação como ícone', async () => {
    const bar = mount(BattleBar, { props: { combat, tokens, canEnd: true, myId: 7 } })
    expect(bar.get('[data-testid="battle-status"]').text()).toBe('Rodada 1')
    expect(bar.get('[data-testid="battle-status"]').attributes('data-tip')).toBe('Vez de Iris. Toque para ver a ordem dos turnos')
    const end = bar.get('[data-testid="bar-end-turn"]')
    expect(end.text()).toBe('')
    expect(end.attributes('data-tip')).toBe('Finalizar ação')
    expect(end.classes()).toContain('max-sm:hidden')
    await end.trigger('click')
    expect(bar.emitted('end-turn')).toHaveLength(1)
    expect(bar.find('[data-testid="bar-roll-initiative"]').exists()).toBe(false)
    // O HUD mostra o botão: a barra não repete
    const withHud = mount(BattleBar, { props: { combat, tokens, canEnd: false, myId: 7 } })
    expect(withHud.find('[data-testid="bar-end-turn"]').exists()).toBe(false)
  })
})
