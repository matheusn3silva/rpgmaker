import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import BattleBar from '@/components/table/BattleBar.vue'
import type { BoardCombat, BoardToken } from '@/types/table.types'

const token = (id: number, name: string, over: Partial<BoardToken> = {}) => ({ id, name, ownerId: 1, dead: false, character: null, ...over }) as BoardToken
/** Iris é do jogador 7; Lobo e Corvo, do Mestre (1). */
const tokens = [token(1, 'Iris', { ownerId: 7 }), token(2, 'Lobo'), token(3, 'Corvo', { dead: true })]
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

describe('BattleBar', () => {
  test('o pedido de rolagem aparece sozinho para quem tem peça para rolar', async () => {
    const bar = mount(BattleBar, { props: { combat: rolling, tokens, canEnd: false, myId: 7 } })
    expect(bar.text()).toContain('Iniciativa: 1 de 2 rolaram')
    await bar.find('[data-testid="bar-roll-initiative"]').trigger('click')
    expect(bar.emitted('roll')).toEqual([[[1]]])

    const master = mount(BattleBar, { props: { combat: rolling, tokens, canEnd: false, myId: 1, isMaster: true } })
    expect(master.find('[data-testid="bar-roll-initiative"]').exists()).toBe(false) // o Lobo já rolou
  })

  test('para o jogador, só a rodada (a vez fica na dica, sem menu) e o Finalizar ação como ícone', async () => {
    const bar = mount(BattleBar, { props: { combat, tokens, canEnd: true, myId: 7 } })
    const status = bar.get('[data-testid="battle-status"]')
    expect(status.text()).toBe('Rodada 1')
    expect(status.element.tagName).toBe('SPAN')
    expect(status.attributes('data-tip')).toBe('Vez de Iris')
    const end = bar.get('[data-testid="bar-end-turn"]')
    expect(end.text()).toBe('')
    expect(end.attributes('data-tip')).toBe('Finalizar ação')
    expect(end.classes()).toContain('max-sm:hidden')
    await end.trigger('click')
    expect(bar.emitted('end-turn')).toHaveLength(1)
    expect(bar.find('[data-testid="battle-menu"]').exists()).toBe(false)
    // O HUD mostra o botão: a barra não repete
    const withHud = mount(BattleBar, { props: { combat, tokens, canEnd: false, myId: 7 } })
    expect(withHud.find('[data-testid="bar-end-turn"]').exists()).toBe(false)
  })

  test('Mestre: tocar na rodada abre o menu com Passar rodada e Finalizar batalha', async () => {
    const bar = mount(BattleBar, { props: { combat, tokens, canEnd: false, myId: 1, isMaster: true }, attachTo: document.body })
    const status = bar.get('[data-testid="battle-status"]')
    expect(status.attributes('data-tip')).toBe('Vez de Iris. Toque para as opções da batalha')
    expect(status.attributes('aria-expanded')).toBe('false')

    await status.trigger('click')
    expect(status.attributes('aria-expanded')).toBe('true')
    expect(bar.find('[data-testid="battle-finish-initiative"]').exists()).toBe(false)
    await bar.get('[data-testid="battle-next-round"]').trigger('click')
    expect(bar.emitted('next-round')).toHaveLength(1)
    expect(bar.find('[data-testid="battle-menu"]').exists()).toBe(false) // fecha ao escolher

    await status.trigger('click')
    await bar.get('[data-testid="battle-end"]').trigger('click')
    expect(bar.emitted('end-battle')).toHaveLength(1)

    // Esc e o toque fora fecham
    await status.trigger('click')
    await bar.get('[data-testid="battle-menu"]').trigger('keydown', { key: 'Escape' })
    expect(bar.find('[data-testid="battle-menu"]').exists()).toBe(false)
    await status.trigger('click')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await bar.vm.$nextTick()
    expect(bar.find('[data-testid="battle-menu"]').exists()).toBe(false)
    bar.unmount()
  })

  test('Mestre, rolando a iniciativa: o menu tem Definir a ordem agora no lugar de Passar rodada', async () => {
    const bar = mount(BattleBar, { props: { combat: rolling, tokens, canEnd: false, myId: 1, isMaster: true } })
    expect(bar.get('[data-testid="battle-status"]').attributes('data-tip')).toBe('Opções da batalha')
    await bar.get('[data-testid="battle-status"]').trigger('click')
    expect(bar.find('[data-testid="battle-next-round"]').exists()).toBe(false)
    await bar.get('[data-testid="battle-finish-initiative"]').trigger('click')
    expect(bar.emitted('finish')).toHaveLength(1)
  })
})
