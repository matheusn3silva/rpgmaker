import { describe, expect, test } from 'vitest'
import {
  battleDropPosition,
  clampHudHeight,
  dragIndex,
  HUD_COLLAPSED,
  HUD_HEIGHT_KEY,
  HUD_HEIGHT_MIN,
  HUD_STORAGE_KEY,
  hudBars,
  hudGroups,
  readHudHeight,
  readHudOpen,
  writeHudHeight,
  writeHudOpen,
} from '@/domain/party-hud'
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
  shield: 0,
  effects: [],
}
const pc = (id: number, name: string, ownerId: number): BoardToken => ({ ...base, id, name, ownerId })
const creature = (id: number, name: string): BoardToken => ({ ...base, id, name, ownerId: 1, character: null, creature: { id: 3, imageUrl: null }, spark: null, maxSpark: null })
const npc = (id: number, name: string): BoardToken => ({ ...base, id, name, ownerId: 1, character: null, npc: { id: 4, imageUrl: null }, spark: null, maxSpark: null })

describe('hudGroups (quem aparece no HUD de Vida)', () => {
  test('Personagens, NPCs e Criaturas, nessa ordem; pelo nome, com números em ordem', () => {
    const groups = hudGroups([creature(5, 'Lobo 10'), npc(4, 'Rhys'), creature(6, 'Lobo 2'), pc(2, 'Zé', 3), pc(3, 'Ana', 3)], {})
    expect(groups.map((g) => [g.id, g.label, g.tokens.map((t) => t.name)])).toEqual([
      ['character', 'Personagens', ['Ana', 'Zé']],
      ['npc', 'NPCs', ['Rhys']],
      ['creature', 'Criaturas', ['Lobo 2', 'Lobo 10']],
    ])
  })

  test('os meus personagens vêm primeiro', () => {
    const [chars] = hudGroups([pc(2, 'Ana', 3), pc(3, 'Zé', 7), pc(4, 'Bia', 3)], { myId: 7 })
    expect(chars!.tokens.map((t) => t.name)).toEqual(['Zé', 'Ana', 'Bia'])
  })

  test('as peças escondidas pela névoa ficam de fora, e os grupos vazios somem', () => {
    const groups = hudGroups([pc(2, 'Ana', 3), creature(5, 'Lobo')], { hiddenIds: [5] })
    expect(groups.map((g) => g.id)).toEqual(['character'])
    expect(hudGroups([], {})).toEqual([])
  })
})

/** Fila: Lobo, Zé, Rhys (a Ana ficou de fora). */
const fight = (over: Partial<BoardCombat> = {}): BoardCombat => ({
  round: 1,
  turn: 0,
  rolling: false,
  currentTokenId: 5,
  entries: [5, 3, 4].map((tokenId) => ({ tokenId, rolled: true, roll: null })),
  ...over,
})
const scene = [pc(2, 'Ana', 3), pc(3, 'Zé', 7), npc(4, 'Rhys'), creature(5, 'Lobo'), creature(6, 'Corvo')]

describe('hudGroups na batalha (pedido do autor em 2026-12-24: a ordem da fila)', () => {
  test('"Na batalha" na ordem da fila; as peças de fora, embaixo, na ordem dos grupos de sempre', () => {
    const groups = hudGroups(scene, { combat: fight(), myId: 7 })
    expect(groups.map((g) => [g.id, g.label, g.tokens.map((t) => t.name)])).toEqual([
      ['battle', 'Na batalha', ['Lobo', 'Zé', 'Rhys']],
      ['outside', 'Fora da batalha', ['Ana', 'Corvo']],
    ])
    // As de fora começam recolhidas, como as criaturas
    expect(HUD_COLLAPSED).toEqual(['creature', 'outside'])
  })

  test('a névoa continua escondendo, dentro e fora da fila; sem ninguém de fora, só a fila', () => {
    expect(hudGroups(scene, { combat: fight(), hiddenIds: [5, 6] }).map((g) => g.tokens.map((t) => t.name))).toEqual([['Zé', 'Rhys'], ['Ana']])
    const all = fight({ entries: scene.map((t) => ({ tokenId: t.id, rolled: false, roll: null })) })
    expect(hudGroups(scene, { combat: all }).map((g) => g.id)).toEqual(['battle'])
  })

  test('acabou a batalha: volta aos grupos (Personagens, NPCs, Criaturas)', () => {
    expect(hudGroups(scene, { combat: null }).map((g) => g.id)).toEqual(['character', 'npc', 'creature'])
  })
})

describe('mudar a fila arrastando os retratos (Mestre)', () => {
  test('dragIndex: conta os retratos (sem o arrastado) com o meio acima do ponteiro', () => {
    const centers = [20, 60, 100, 140]
    expect(dragIndex(centers, 0, 20)).toBe(0) // não andou
    expect(dragIndex(centers, 0, 70)).toBe(1) // passou do 2º
    expect(dragIndex(centers, 0, 500)).toBe(3) // foi para o fim
    expect(dragIndex(centers, 3, 10)).toBe(0) // do fim para o começo
    expect(dragIndex(centers, 2, 50)).toBe(1)
  })

  test('battleDropPosition: a peça toma o lugar da que estava ali, na fila do servidor', () => {
    const combat = fight() // fila: 5, 3, 4
    expect(battleDropPosition(combat, [5, 3, 4], 5, 2)).toBe(2) // Lobo para o fim
    expect(battleDropPosition(combat, [5, 3, 4], 4, 0)).toBe(0) // Rhys para o começo
    expect(battleDropPosition(combat, [5, 3, 4], 3, 1)).toBeNull() // não mudou
    expect(battleDropPosition(combat, [5, 3, 4], 3, 9)).toBe(2) // além do fim: o último lugar
    expect(battleDropPosition(combat, [5, 3, 4], 99, 0)).toBeNull() // peça fora da lista
  })

  test('com a névoa escondendo uma peça da fila, a posição é a do servidor', () => {
    // O Mestre vendo como jogador: o Zé (3) está escondido; arrastar o Rhys para cima do Lobo
    expect(battleDropPosition(fight(), [5, 4], 4, 0)).toBe(0)
    expect(battleDropPosition(fight(), [5, 4], 5, 1)).toBe(2)
  })
})

describe('hudBars (as barras do retrato)', () => {
  test('personagem: Vida e Centelha para todos', () => {
    expect(hudBars(base, false)).toEqual({ hp: { value: 8, max: 10, percent: 80, shieldPercent: 0 }, spark: { value: 3, max: 5, percent: 60 } })
  })

  test('o escudo entra depois da Vida, na mesma barra', () => {
    const bars = hudBars({ ...base, hp: 6, shield: 4 }, false)
    expect(bars.hp).toEqual({ value: 6, max: 10, percent: 60, shieldPercent: 40 })
    // Vida cheia + escudo: a barra cresce para caber os dois
    expect(hudBars({ ...base, hp: 10, shield: 10 }, false).hp).toMatchObject({ percent: 50, shieldPercent: 50 })
  })

  test('criatura e NPC: a Vida só para quem controla (o Mestre); sem Centelha', () => {
    expect(hudBars(creature(5, 'Lobo'), false)).toEqual({ hp: null, spark: null })
    expect(hudBars(npc(4, 'Rhys'), true).hp).toEqual({ value: 8, max: 10, percent: 80, shieldPercent: 0 })
  })

  test('sem Vida (sistema sem Vida) ou sem Centelha: a barra não aparece', () => {
    expect(hudBars({ ...base, maxHp: 0, hp: 0, maxSpark: 0, spark: 0 }, true)).toEqual({ hp: null, spark: null })
  })
})

describe('HUD aberto ou recolhido (lembrado no aparelho)', () => {
  test('começa aberto; guarda a escolha', () => {
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    expect(readHudOpen(storage)).toBe(true)
    writeHudOpen(storage, false)
    expect(store.get(HUD_STORAGE_KEY)).toBe('closed')
    expect(readHudOpen(storage)).toBe(false)
    writeHudOpen(storage, true)
    expect(readHudOpen(storage)).toBe(true)
  })

  test('altura da lista: entre o mínimo e o espaço do mapa; lembrada; null = automática', () => {
    expect(clampHudHeight(300, 500)).toBe(300)
    expect(clampHudHeight(900, 500)).toBe(500)
    expect(clampHudHeight(10, 500)).toBe(HUD_HEIGHT_MIN)
    // Tela pequena demais: fica no mínimo
    expect(clampHudHeight(300, 20)).toBe(HUD_HEIGHT_MIN)
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) }
    expect(readHudHeight(storage)).toBeNull()
    writeHudHeight(storage, 260.4)
    expect(store.get(HUD_HEIGHT_KEY)).toBe('260')
    expect(readHudHeight(storage)).toBe(260)
    writeHudHeight(storage, null)
    expect(readHudHeight(storage)).toBeNull()
    store.set(HUD_HEIGHT_KEY, 'abc')
    expect(readHudHeight(storage)).toBeNull()
  })

  test('sem armazenamento (modo privado): aberto e sem erro', () => {
    const broken = {
      getItem: () => {
        throw new Error('bloqueado')
      },
      setItem: () => {
        throw new Error('bloqueado')
      },
    }
    expect(readHudOpen(broken)).toBe(true)
    expect(() => writeHudOpen(broken, false)).not.toThrow()
    expect(readHudOpen(undefined)).toBe(true)
  })
})
