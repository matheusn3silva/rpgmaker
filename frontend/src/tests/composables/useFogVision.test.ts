import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { useFogVision } from '@/composables/useFogVision'
import type { Board, BoardToken } from '@/types/table.types'

const token = (id: number, x: number, y: number, ownerId: number, vision: number | null = null): BoardToken => ({
  id,
  sceneId: 1,
  x,
  y,
  size: 1,
  dead: false,
  clone: false,
  vision,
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

function makeBoard(over: Partial<Board> = {}): Board {
  return {
    sceneId: 1,
    sceneName: 'Cena 1',
    background: null,
    showGrid: true,
    fog: { enabled: true, rects: [], version: 0 },
    walls: [],
    tokens: [token(1, 0, 0, 7, 4), token(2, 3, 0, 99), token(3, 30, 0, 99)],
    drawings: [],
    combat: null,
    explored: [],
    ...over,
  }
}

function setup(board: Board, master = false, preview: number[] | null = null) {
  const state = ref(board)
  const save = vi.fn(() => Promise.resolve())
  const scope = effectScope()
  const vision = scope.run(() =>
    useFogVision({
      board: () => state.value,
      isMaster: () => master,
      canControl: (t) => t.ownerId === 7,
      previewIds: () => preview,
      setExplored: (spans) => (state.value.explored = spans),
      save,
    }),
  )!
  return { state, save, scope, ...vision }
}

describe('useFogVision', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  test('peças dos outros fora da vista ficam escondidas; a parede também esconde', async () => {
    const { hiddenTokenIds, state } = setup(makeBoard())
    expect(hiddenTokenIds.value).toEqual([3])
    state.value = makeBoard({ walls: [{ id: 'w', x1: 2, y1: -3, x2: 2, y2: 3 }] })
    expect(hiddenTokenIds.value).toEqual([2, 3])
  })

  test('revelada pelo Mestre: aparece mesmo longe', () => {
    const { hiddenTokenIds } = setup(makeBoard({ fog: { enabled: true, rects: [{ x: 29, y: -1, w: 3, h: 3, reveal: true }], version: 0 } }))
    expect(hiddenTokenIds.value).toEqual([])
  })

  test('o Mestre e a névoa desligada: nada escondido, sem visão calculada', () => {
    expect(setup(makeBoard(), true).visionAreas.value).toBeUndefined()
    expect(setup(makeBoard({ fog: { enabled: false, rects: [], version: 0 } })).hiddenTokenIds.value).toEqual([])
  })

  test('o que a peça vê entra na penumbra e vai ao servidor uma vez, depois de um tempo', async () => {
    const { state, save, scope } = setup(makeBoard({ tokens: [token(1, 0, 0, 7, null)] }))
    // A peça passa a enxergar 1 casa: mais casas entram na penumbra
    state.value = makeBoard({ tokens: [token(1, 0, 0, 7, 1)] })
    await nextTick()
    expect(state.value.explored.length).toBeGreaterThan(0)
    expect(save).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenCalledWith(1, 0, state.value.explored)

    // Nada novo: não manda de novo
    state.value = { ...state.value, tokens: [token(1, 0, 0, 7, 1)] }
    await nextTick()
    vi.advanceTimersByTime(1000)
    expect(save).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  test('Ver como jogador: o Mestre vê pela peça escolhida, com as paredes, sem gravar penumbra', async () => {
    const walls = [{ id: 'w', x1: 2, y1: -3, x2: 2, y2: 3 }]
    const { visionAreas, hiddenTokenIds, state, save } = setup(makeBoard({ walls }), true, [1])
    expect(visionAreas.value).toHaveLength(1)
    // A peça 1 vê 4 casas, mas a parede esconde a 2; a 3 está longe
    expect(hiddenTokenIds.value).toEqual([2, 3])
    await nextTick()
    vi.advanceTimersByTime(1000)
    expect(state.value.explored).toEqual([])
    expect(save).not.toHaveBeenCalled()
  })

  test('Ver como jogador com a névoa desligada: nada muda', () => {
    expect(setup(makeBoard({ fog: { enabled: false, rects: [], version: 0 } }), true, [1]).visionAreas.value).toBeUndefined()
  })
})
