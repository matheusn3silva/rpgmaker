// @vitest-environment jsdom
import { beforeAll, describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import TableCanvas from '@/components/table/TableCanvas.vue'
import type { BoardToken } from '@/types/table.types'

// O jsdom não tem ResizeObserver nem captura de ponteiro
beforeAll(() => {
  setActivePinia(createPinia())
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  Element.prototype.setPointerCapture ??= () => undefined
  Element.prototype.releasePointerCapture ??= () => undefined
})

const SCALE = 50
const token = (id: number, x: number, y: number, ownerId = 1): BoardToken => ({
  id,
  sceneId: 1,
  x,
  y,
  size: 1,
  dead: false,
  clone: false,
  vision: null,
  ownerId,
  name: `Peça ${id}`,
  hp: 10,
  maxHp: 10,
  spark: null,
  maxSpark: null,
  embers: null,
  maxEmbers: null,
  character: null,
  creature: null,
  npc: null,
  pulses: null,
  emberPulses: null,
  shield: 0,
  effects: [],
})

function setup(tokens: BoardToken[], extra: Record<string, unknown> = {}) {
  return mount(TableCanvas, {
    attachTo: document.body,
    props: {
      tokens,
      drawings: [],
      tool: 'move',
      drawShape: 'free',
      drawColor: '#000',
      drawWidth: 2,
      isMaster: false,
      canControl: (t: BoardToken) => t.ownerId === 1,
      canErase: () => false,
      background: null,
      showGrid: true,
      fog: { enabled: false, rects: [], version: 0 },
      fogReveal: true,
      camera: { x: 0, y: 0, scale: SCALE },
      selected: null,
      selection: [],
      'onUpdate:selected': () => undefined,
      ...extra,
    } as never,
  })
}

/** Dispara um evento de ponteiro (o jsdom não tem PointerEvent) num ponto da tela, em casas. */
function pointer(target: Element, type: string, cell: { x: number; y: number }, init: MouseEventInit = {}) {
  const event = new MouseEvent(type, { bubbles: true, clientX: cell.x * SCALE, clientY: cell.y * SCALE, button: 0, ...init })
  Object.assign(event, { pointerId: 1, pointerType: 'mouse' })
  target.dispatchEvent(event)
}

function click(wrapper: ReturnType<typeof setup>, id: number, at: { x: number; y: number }, init: MouseEventInit = {}) {
  const el = wrapper.get(`[data-token-id="${id}"]`).element
  pointer(el, 'pointerdown', at, init)
  pointer(el, 'pointerup', at, init)
}

const lastModel = (wrapper: ReturnType<typeof setup>, name: string) => wrapper.emitted(name)?.slice(-1)[0]?.[0]

describe('TableCanvas: modo de mirar (habilidade com alvos)', () => {
  test('tocar numa peça avisa o alvo, sem escolher nem arrastar; a peça escolhida ganha a mira', async () => {
    const wrapper = setup([token(1, 0, 0), token(2, 2, 0, 2)], { aimTargets: [] })
    click(wrapper, 2, { x: 2.5, y: 0.5 })
    click(wrapper, 1, { x: 0.5, y: 0.5 })
    expect(wrapper.emitted('aim')).toEqual([[2], [1]])
    expect(wrapper.emitted('update:selected')).toBeUndefined()
    expect(wrapper.find('[data-testid="token-target"]').exists()).toBe(false)
    await wrapper.setProps({ aimTargets: [2] } as never)
    expect(wrapper.get('[data-token-id="2"]').find('[data-testid="token-target"]').exists()).toBe(true)
    expect(wrapper.get('[data-token-id="1"]').find('[data-testid="token-target"]').exists()).toBe(false)
    // Arrastar a sua peça não a move enquanto mira
    const el = wrapper.get('[data-token-id="1"]').element
    pointer(el, 'pointerdown', { x: 0.5, y: 0.5 })
    pointer(el, 'pointermove', { x: 0.5, y: 3.5 })
    pointer(el, 'pointerup', { x: 0.5, y: 3.5 })
    expect(wrapper.emitted('move')).toBeUndefined()
    // Enter na peça também escolhe o alvo
    await wrapper.get('[data-token-id="1"]').trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('aim')!.slice(-1)[0]).toEqual([1])
    wrapper.unmount()
  })
})

describe('TableCanvas: várias peças, como no Windows', () => {
  test('Ctrl + clique junta peças na seleção; clique simples volta a uma só', async () => {
    const wrapper = setup([token(1, 0, 0), token(2, 2, 0)])
    click(wrapper, 1, { x: 0.5, y: 0.5 })
    await wrapper.setProps({ selected: 1 } as never)
    click(wrapper, 2, { x: 2.5, y: 0.5 }, { ctrlKey: true })
    expect(lastModel(wrapper, 'update:selection')).toEqual([1, 2])
    await wrapper.setProps({ selection: [1, 2] } as never)
    click(wrapper, 2, { x: 2.5, y: 0.5 })
    expect(lastModel(wrapper, 'update:selection')).toEqual([])
    expect(lastModel(wrapper, 'update:selected')).toBe(2)
    wrapper.unmount()
  })

  test('Shift + arrastar no vazio seleciona as suas peças dentro do retângulo', async () => {
    const wrapper = setup([token(1, 0, 0), token(2, 1, 1), token(3, 1, 0, 2), token(4, 6, 6)])
    // O componente começa com um comentário: o tabuleiro é a div logo depois
    const root = wrapper.get('div.touch-none').element
    pointer(root, 'pointerdown', { x: -1, y: -1 }, { shiftKey: true })
    pointer(root, 'pointermove', { x: 2.5, y: 2.5 }, { shiftKey: true })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-testid="marquee"]').exists()).toBe(true)
    pointer(root, 'pointerup', { x: 2.5, y: 2.5 }, { shiftKey: true })
    // A peça 3 é de outro jogador; a 4 ficou de fora
    expect(lastModel(wrapper, 'update:selection')).toEqual([1, 2])
    wrapper.unmount()
  })

  test('arrastar uma peça da seleção leva todas juntas', async () => {
    const wrapper = setup([token(1, 0, 0), token(2, 1, 0), token(3, 5, 5, 2)], { selected: 1, selection: [1, 2] })
    const el = wrapper.get('[data-token-id="1"]').element
    pointer(el, 'pointerdown', { x: 0.5, y: 0.5 })
    pointer(el, 'pointermove', { x: 0.5, y: 2.5 })
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('[data-testid="drop-cell"]')).toHaveLength(2)
    pointer(el, 'pointerup', { x: 0.5, y: 2.5 })
    expect(wrapper.emitted('move-group')).toEqual([
      [
        [
          { id: 1, x: 0, y: 2 },
          { id: 2, x: 1, y: 2 },
        ],
      ],
    ])
    expect(wrapper.emitted('move')).toBeUndefined()
    wrapper.unmount()
  })

  test('o grupo não cai em cima de uma peça parada', () => {
    const wrapper = setup([token(1, 0, 0), token(2, 1, 0), token(3, 1, 2, 2)], { selected: 1, selection: [1, 2] })
    const el = wrapper.get('[data-token-id="1"]').element
    pointer(el, 'pointerdown', { x: 0.5, y: 0.5 })
    pointer(el, 'pointermove', { x: 0.5, y: 2.5 })
    pointer(el, 'pointerup', { x: 0.5, y: 2.5 })
    expect(wrapper.emitted('move-group')).toBeUndefined()
    expect(wrapper.emitted('blocked')).toHaveLength(1)
    wrapper.unmount()
  })

  test('no modo "Selecionar várias", tocar já junta (sem Ctrl)', () => {
    const wrapper = setup([token(1, 0, 0), token(2, 2, 0)], { multiSelect: true, selected: 1 })
    click(wrapper, 2, { x: 2.5, y: 0.5 })
    expect(lastModel(wrapper, 'update:selection')).toEqual([1, 2])
    wrapper.unmount()
  })
})
