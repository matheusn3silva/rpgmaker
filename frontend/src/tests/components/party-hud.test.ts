// @vitest-environment jsdom
import { beforeEach, describe, expect, test } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import HitBar from '@/components/table/HitBar.vue'
import PartyHud from '@/components/table/PartyHud.vue'
import { HUD_HEIGHT_KEY, HUD_HEIGHT_MIN, HUD_HEIGHT_STEP, HUD_STORAGE_KEY } from '@/domain/party-hud'
import type { BoardCombat, BoardToken } from '@/types/table.types'

const base: BoardToken = {
  id: 1,
  sceneId: 1,
  x: 0,
  y: 0,
  ownerId: 2,
  name: 'Iris',
  hp: 8,
  maxHp: 10,
  spark: 3,
  maxSpark: 5,
  embers: 1,
  maxEmbers: 1,
  character: { id: 9, name: 'Iris', level: 1, photoUrl: null, class: null },
  creature: null,
  npc: null,
  pulses: null,
  emberPulses: null,
  size: 1,
  dead: false,
  clone: false,
  vision: null,
  shield: 2,
  effects: [],
}
const wolf: BoardToken = { ...base, id: 5, name: 'Lobo', ownerId: 1, character: null, creature: { id: 3, imageUrl: null }, spark: null, maxSpark: null, shield: 0 }
const rhys: BoardToken = { ...base, id: 6, name: 'Rhys', ownerId: 1, character: null, npc: { id: 4, imageUrl: null }, spark: null, maxSpark: null, shield: 0 }

function mountHud(props: Record<string, unknown> = {}) {
  return mount(PartyHud, { props: { tokens: [base, wolf, rhys], canControl: () => false, myId: 2, ...props } })
}

beforeEach(() => localStorage.clear())

describe('PartyHud (Vida na mesa)', () => {
  test('mostra cada peça com a Vida e a Centelha; a dos monstros só para quem controla', () => {
    const wrapper = mountHud()
    const iris = wrapper.get('[data-testid="party-frame-1"]')
    expect(iris.text()).toContain('Iris')
    expect(iris.get('[data-testid="party-frame-hp"]').text()).toContain('8/10')
    expect(iris.find('[data-testid="party-frame-spark"]').exists()).toBe(true)
    // NPC: o nome sim, a Vida não (jogador)
    expect(wrapper.get('[data-testid="party-frame-6"]').find('[data-testid="party-frame-hp"]').exists()).toBe(false)
    // O Mestre vê
    const master = mountHud({ canControl: () => true })
    expect(master.get('[data-testid="party-frame-6"]').get('[data-testid="party-frame-hp"]').text()).toContain('8/10')
  })

  test('as criaturas começam recolhidas; mirando, aparecem sozinhas', async () => {
    const wrapper = mountHud()
    expect(wrapper.find('[data-testid="party-frame-5"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="party-hud-creature-toggle"]').text()).toContain('Criaturas (1)')
    await wrapper.get('[data-testid="party-hud-creature-toggle"]').trigger('click')
    expect(wrapper.find('[data-testid="party-frame-5"]').exists()).toBe(true)

    const aiming = mountHud({ targets: [] })
    expect(aiming.find('[data-testid="party-frame-5"]').exists()).toBe(true)
  })

  test('peça escondida pela névoa não aparece', () => {
    const wrapper = mountHud({ hiddenIds: [6] })
    expect(wrapper.find('[data-testid="party-frame-6"]').exists()).toBe(false)
  })

  test('tocar num retrato avisa a peça (com Ctrl, para juntar); os alvos ficam marcados', async () => {
    const wrapper = mountHud({ targets: [6] })
    await wrapper.get('[data-testid="party-frame-1"]').trigger('click')
    await wrapper.get('[data-testid="party-frame-6"]').trigger('click', { ctrlKey: true })
    expect(wrapper.emitted('pick')).toEqual([
      [1, false],
      [6, true],
    ])
    expect(wrapper.get('[data-testid="party-frame-6"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-testid="party-frame-1"]').attributes('aria-pressed')).toBe('false')
  })

  test('recolher esconde os retratos e fica lembrado; "Dano e cura" liga o modo', async () => {
    const wrapper = mountHud()
    await wrapper.get('[data-testid="party-hud-hit"]').trigger('click')
    expect(wrapper.emitted('hit-mode')).toHaveLength(1)
    await wrapper.get('[data-testid="party-hud-toggle"]').trigger('click')
    expect(wrapper.find('[data-testid="party-frame-1"]').exists()).toBe(false)
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(localStorage.getItem(HUD_STORAGE_KEY)).toBe('closed')
    expect(mountHud({ open: false }).find('[data-testid="party-frame-1"]').exists()).toBe(false)
  })

  test('na sua vez, o botão de finalizar a ação fica à direita do seu retrato, só com o ícone', async () => {
    const wrapper = mountHud({ currentTokenId: 1, endTurnId: 1 })
    await flushPromises()
    const end = wrapper.get('[data-testid="party-end-turn"]')
    expect(end.text()).toBe('')
    expect(end.attributes('data-tip')).toBe('Finalizar ação')
    // Só no computador (no celular, o botão com o nome fica embaixo do mapa)
    expect(end.classes()).toContain('max-sm:hidden')
    await end.trigger('click')
    expect(wrapper.emitted('end-turn')).toHaveLength(1)
    expect(wrapper.emitted('end-visible')).toEqual([[true]])
    // Sem ser a sua vez: nada
    expect(mountHud({ currentTokenId: 1 }).find('[data-testid="party-end-turn"]').exists()).toBe(false)
  })

  test('na vez de uma criatura, o grupo das criaturas abre sozinho', () => {
    const wrapper = mountHud({ currentTokenId: 5 })
    expect(wrapper.find('[data-testid="party-frame-5"]').exists()).toBe(true)
  })

  test('a alça muda a altura da lista (setas do teclado) e dois toques voltam ao automático', async () => {
    const wrapper = mountHud()
    const list = () => wrapper.get('[data-testid="party-hud-list"]')
    expect(list().attributes('style')).toBeUndefined()
    const grip = wrapper.get('[data-testid="party-hud-grip"]')
    await grip.trigger('keydown', { key: 'ArrowDown' })
    await grip.trigger('keydown', { key: 'ArrowDown' })
    // Começa do mínimo (no teste, a lista não tem altura) e cresce de 24 em 24
    expect(list().attributes('style')).toContain(`max-height: ${HUD_HEIGHT_MIN + HUD_HEIGHT_STEP}px`)
    expect(localStorage.getItem(HUD_HEIGHT_KEY)).toBe(String(HUD_HEIGHT_MIN + HUD_HEIGHT_STEP))
    await grip.trigger('dblclick')
    expect(list().attributes('style')).toBeUndefined()
    expect(localStorage.getItem(HUD_HEIGHT_KEY)).toBeNull()
  })
})

const zara: BoardToken = { ...base, id: 7, name: 'Zara', ownerId: 3, character: { id: 10, name: 'Zara', level: 1, photoUrl: null, class: null } }
/** Fila: Lobo, Iris, Rhys (a Zara ficou de fora). */
const fight = (over: Partial<BoardCombat> = {}): BoardCombat => ({
  round: 2,
  turn: 0,
  rolling: false,
  currentTokenId: 5,
  entries: [5, 1, 6].map((tokenId) => ({ tokenId, rolled: true, roll: null })),
  ...over,
})
function mountFight(props: Record<string, unknown> = {}) {
  return mount(PartyHud, { props: { tokens: [base, wolf, rhys, zara], canControl: () => true, myId: 1, isMaster: true, combat: fight(), ...props } })
}
const order = (wrapper: ReturnType<typeof mountFight>) =>
  wrapper
    .get('[data-testid="party-hud-group-battle"]')
    .findAll('[data-frame-id]')
    .map((f) => Number(f.attributes('data-frame-id')))

describe('PartyHud na batalha (o painel Batalha saiu em 2026-12-24)', () => {
  test('a lista segue a ordem da fila; quem está fora fica recolhido embaixo', async () => {
    const wrapper = mountFight()
    expect(order(wrapper)).toEqual([5, 1, 6])
    expect(wrapper.find('[data-testid="party-frame-7"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="party-hud-outside-toggle"]').text()).toContain('Fora da batalha (1)')
    await wrapper.get('[data-testid="party-hud-outside-toggle"]').trigger('click')
    expect(wrapper.find('[data-testid="party-frame-7"]').exists()).toBe(true)
    // Acabou a batalha: volta aos grupos
    await wrapper.setProps({ combat: null })
    expect(wrapper.find('[data-testid="party-hud-group-battle"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="party-hud-group-character"]').exists()).toBe(true)
  })

  test('rolando a iniciativa: o resultado de quem já rolou e o dado apagado em quem falta (sem arrastar)', () => {
    const rolling = fight({
      rolling: true,
      round: 0,
      currentTokenId: null,
      entries: [
        { tokenId: 5, rolled: true, roll: { natural: 17, total: 17, outcome: 'BOM' } },
        { tokenId: 1, rolled: false, roll: null },
      ],
    })
    const wrapper = mountFight({ combat: rolling, testRule: 'D20_TABELA' })
    expect(wrapper.get('[data-testid="party-frame-5"]').get('[data-testid="party-initiative"]').text()).toBe('Bom · 17')
    expect(wrapper.get('[data-testid="party-frame-1"]').find('[data-testid="party-initiative-pending"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="party-reorder-5"]').exists()).toBe(false)
  })

  test('Mestre: a alça muda a fila com as setas do teclado; o jogador (e quem está mirando) não tem alça', async () => {
    const wrapper = mountFight()
    await wrapper.get('[data-testid="party-reorder-5"]').trigger('keydown', { key: 'ArrowDown' })
    await wrapper.get('[data-testid="party-reorder-5"]').trigger('keydown', { key: 'ArrowUp' }) // já é o primeiro
    await wrapper.get('[data-testid="party-reorder-6"]').trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.emitted('move')).toEqual([
      [5, 1],
      [6, 1],
    ])
    expect(mountFight({ isMaster: false }).find('[data-testid="party-reorder-5"]').exists()).toBe(false)
    expect(mountFight({ targets: [] }).find('[data-testid="party-reorder-5"]').exists()).toBe(false)
    // As peças de fora não entram na fila arrastando
    const outside = mountFight()
    await outside.get('[data-testid="party-hud-outside-toggle"]').trigger('click')
    expect(outside.find('[data-testid="party-reorder-7"]').exists()).toBe(false)
  })

  test('Mestre: arrastar o retrato pela alça e soltar mais embaixo muda a fila (o toque que vem junto não escolhe)', async () => {
    const wrapper = mountFight({ battleBusy: false })
    await wrapper.get('[data-testid="party-reorder-5"]').trigger('pointerdown', { pointerId: 1, clientY: 0, button: 0 })
    window.dispatchEvent(Object.assign(new Event('pointermove'), { pointerId: 1, clientY: 200 }))
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-testid="party-frame-5"]').classes()).toContain('party-frame-lifted')
    window.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 1, clientY: 200 }))
    await wrapper.vm.$nextTick()
    // Foi para o fim da fila (o lugar do Rhys)
    expect(wrapper.emitted('move')).toEqual([[5, 2]])
    await wrapper.get('[data-testid="party-frame-5"]').trigger('click')
    expect(wrapper.emitted('pick')).toBeUndefined()
  })

  test('Batalha (Mestre, sem batalha) liga a escolha de quem entra, marcada com ✓', async () => {
    const wrapper = mountHud({ isMaster: true })
    await wrapper.get('[data-testid="party-hud-battle"]').trigger('click')
    expect(wrapper.emitted('battle-mode')).toHaveLength(1)
    expect(mountHud().find('[data-testid="party-hud-battle"]').exists()).toBe(false) // jogador
    expect(mountFight().find('[data-testid="party-hud-battle"]').exists()).toBe(false) // já tem batalha

    const picking = mountHud({ isMaster: true, starting: true, targets: [1], mark: 'join' })
    expect(picking.get('[data-testid="party-hud-battle"]').attributes('aria-pressed')).toBe('true')
    expect(picking.get('[data-testid="party-frame-1"]').classes()).toContain('party-frame-join')
    expect(picking.get('[data-testid="party-frame-1"]').classes()).not.toContain('party-frame-target')
  })
})

describe('HitBar (dano e cura em várias peças)', () => {
  test('sem alvos, os botões ficam desligados; com alvos, envia o golpe para todos', async () => {
    const none = mount(HitBar, { props: { count: 0 } })
    await none.get('[data-testid="hit-shortcut-2"]').trigger('click')
    expect(none.get('[data-testid="hit-damage"]').attributes('disabled')).toBeDefined()
    expect(none.get('[data-testid="hit-count"]').text()).toBe('Nenhuma peça escolhida')

    const wrapper = mount(HitBar, { props: { count: 3 } })
    expect(wrapper.get('[data-testid="hit-count"]').text()).toBe('3 peças escolhidas')
    await wrapper.get('[data-testid="hit-shortcut-10"]').trigger('click')
    await wrapper.get('[data-testid="hit-type-IGNORA"]').trigger('click')
    await wrapper.get('form[aria-label="Dano ou cura"]').trigger('submit')
    expect(wrapper.emitted('hit')).toEqual([[{ kind: 'DANO', amount: 10, damageType: 'IGNORA' }]])
    // O número limpa; o tipo fica para o próximo golpe
    await wrapper.get('[data-testid="hit-shortcut-1"]').trigger('click')
    await wrapper.get('button[aria-label="Mais 1"]').trigger('click')
    await wrapper.get('form[aria-label="Dano ou cura"]').trigger('submit')
    expect(wrapper.emitted('hit')![1]).toEqual([{ kind: 'DANO', amount: 2, damageType: 'IGNORA' }])
  })

  test('Soltar e Pronto', async () => {
    const wrapper = mount(HitBar, { props: { count: 2 } })
    await wrapper.get('[data-testid="hit-clear"]').trigger('click')
    await wrapper.get('[data-testid="hit-done"]').trigger('click')
    expect(wrapper.emitted('clear')).toHaveLength(1)
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})
