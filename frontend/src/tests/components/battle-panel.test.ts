import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import BattlePanel from '@/components/table/BattlePanel.vue'
import type { BoardCombat, BoardToken } from '@/types/table.types'

const token = (id: number, name: string, over: Partial<BoardToken> = {}) => ({ id, name, ownerId: 1, dead: false, character: null, ...over }) as BoardToken
const tokens = [token(1, 'Iris'), token(2, 'Lobo'), token(3, 'Corvo', { dead: true })]
const combat: BoardCombat = {
  round: 1,
  turn: 0,
  currentTokenId: 1,
  entries: [
    { tokenId: 1, initiative: 12 },
    { tokenId: 2, initiative: 0 },
  ],
}

function mountPanel(props: Partial<{ combat: BoardCombat | null; isMaster: boolean; canEnd: boolean }> = {}) {
  return mount(BattlePanel, {
    props: { combat, tokens, isMaster: true, canEnd: true, ...props },
    global: { stubs: { Teleport: true } },
  })
}

describe('BattlePanel', () => {
  test('sem batalha: o Mestre marca quem entra (as vivas) e começa', async () => {
    const wrapper = mountPanel({ combat: null })
    const boxes = wrapper.findAll('input[type="checkbox"]')
    expect(boxes.map((b) => (b.element as HTMLInputElement).checked)).toEqual([true, true, false])
    await wrapper.findAll('button').find((b) => b.text().includes('Começar batalha'))!.trigger('click')
    expect(wrapper.emitted('start')).toEqual([[[1, 2]]])
  })

  test('sem batalha, o jogador só lê o aviso', () => {
    const wrapper = mountPanel({ combat: null, isMaster: false })
    expect(wrapper.text()).toContain('Nenhuma batalha agora')
    expect(wrapper.find('input[type="checkbox"]').exists()).toBe(false)
  })

  test('mostra a rodada, a fila e quem está na vez', () => {
    const wrapper = mountPanel()
    expect(wrapper.find('[data-testid="battle-round"]').text()).toBe('Rodada 1')
    const rows = wrapper.findAll('[data-testid="combatant"]')
    expect(rows.map((r) => r.text().includes('Na vez'))).toEqual([true, false])
    expect(rows[0]!.attributes('aria-current')).toBe('step')
  })

  test('o Mestre muda a Iniciativa, reordena, põe e tira peças', async () => {
    const wrapper = mountPanel()
    const input = wrapper.find('input[aria-label="Iniciativa de Lobo"]')
    await input.setValue('15')
    expect(wrapper.emitted('initiative')).toEqual([[2, 15]])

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
    const wrapper = mountPanel({ isMaster: false, canEnd: false })
    expect(wrapper.text()).not.toContain('Finalizar ação')
    expect(wrapper.text()).not.toContain('Passar rodada')
    expect(wrapper.find('input[aria-label="Iniciativa de Lobo"]').exists()).toBe(false)
  })
})
