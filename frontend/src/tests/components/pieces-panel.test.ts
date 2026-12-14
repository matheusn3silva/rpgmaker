// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import PiecesPanel from '@/components/table/PiecesPanel.vue'
import { emptyNpc } from '@/domain/npc'
import type { Npc } from '@/types/npc.types'
import type { BoardToken } from '@/types/table.types'

/** Abre uma aba do painel (a última aberta fica lembrada entre os testes, como na página). */
async function openTab(wrapper: ReturnType<typeof mountPanel>, tab: string) {
  await wrapper.get(`[data-testid="pieces-tab-${tab}"]`).trigger('click')
}

const npc = (id: number, name: string, extra: Partial<Npc> = {}): Npc => ({
  ...emptyNpc(),
  id,
  name,
  occupation: '',
  personality: '',
  imageUrl: null,
  maxHp: 10,
  movement: null,
  dexterity: 10,
  category: 'NEUTRO',
  world: null,
  system: { id: 1, key: 'RPGMAKER', name: 'RPG Maker', official: true },
  systemSheet: {},
  onBoard: 0,
  ...extra,
})

function mountPanel(props: Partial<{ isMaster: boolean; npcs: Npc[] | null; tokens: BoardToken[] }> = {}) {
  return mount(PiecesPanel, {
    props: {
      tokens: [],
      myCharacters: [],
      system: { id: 1, name: 'RPG Maker' },
      otherSystemCount: 0,
      canControl: () => true,
      isMaster: true,
      selected: null,
      busyKey: null,
      creatures: [],
      npcs: [npc(3, 'Capitão Rhys', { occupation: 'Capitão da guarda', importance: 'IMPORTANTE', maxHp: 18 })],
      ...props,
    },
    global: { stubs: { RouterLink: true, TableDrawer: { template: '<div><slot /></div>' } } },
  })
}

describe('PiecesPanel — abas', () => {
  test('o Mestre vê as quatro abas lado a lado, com ícone; o jogador, Personagens e Na mesa', () => {
    const tabs = (w: ReturnType<typeof mountPanel>) => w.findAll('[role="tab"]').map((t) => t.text())
    const master = mountPanel()
    expect(tabs(master)).toEqual(['Personagens', 'NPCs', 'Bestiário', 'Na mesa'])
    expect(master.findAll('[role="tab"] svg')).toHaveLength(4)
    expect(tabs(mountPanel({ isMaster: false }))).toEqual(['Personagens', 'Na mesa'])
  })

  test('cada aba mostra só o conteúdo dela; a Criatura avulsa fica embaixo de todas', async () => {
    const wrapper = mountPanel()
    for (const [tab, testid] of [
      ['characters', 'pieces-characters'],
      ['npcs', 'pieces-npcs'],
      ['bestiary', 'pieces-bestiary'],
      ['board', 'pieces-board'],
    ]) {
      await openTab(wrapper, tab!)
      const shown = ['pieces-characters', 'pieces-npcs', 'pieces-bestiary', 'pieces-board'].filter((id) => wrapper.find(`[data-testid="${id}"]`).exists())
      expect(shown).toEqual([testid])
      expect(wrapper.find('[data-testid="pieces-loose-creature"]').exists()).toBe(true)
    }
  })

  test('a aba Na mesa lista as peças da cena e leva até elas', async () => {
    const wrapper = mountPanel({ tokens: [{ id: 7, name: 'Lobo', hp: 4, maxHp: 10, dead: false, character: null, npc: null, creature: null } as BoardToken] })
    await openTab(wrapper, 'board')
    const board = wrapper.get('[data-testid="pieces-board"]')
    expect(board.text()).toContain('1 peça nesta cena')
    await board.get('button').trigger('click')
    expect(wrapper.emitted('focus')).toEqual([[7]])
  })

  test('o jogador não vê a Criatura avulsa', () => {
    expect(mountPanel({ isMaster: false }).find('[data-testid="pieces-loose-creature"]').exists()).toBe(false)
  })
})

describe('PiecesPanel — NPCs', () => {
  test('o Mestre vê os NPCs e coloca um na mesa', async () => {
    const wrapper = mountPanel()
    await openTab(wrapper, 'npcs')
    const section = wrapper.find('[data-testid="pieces-npcs"]')
    expect(section.text()).toContain('Capitão Rhys')
    expect(section.text()).toContain('Capitão da guarda · Importante · Vida 18')
    await section.findAll('button').find((b) => b.text().includes('Colocar'))!.trigger('click')
    expect(wrapper.emitted('place-npc')?.[0]?.[0]).toMatchObject({ id: 3, name: 'Capitão Rhys' })
  })

  test('sem NPCs, avisa onde criar; com mais de 5, dá para buscar', async () => {
    const empty = mountPanel({ npcs: [] })
    await openTab(empty, 'npcs')
    expect(empty.find('[data-testid="pieces-npcs"]').text()).toContain('Nenhum NPC')
    const many = Array.from({ length: 6 }, (_, i) => npc(i + 1, i === 5 ? 'Dona Mara' : `Guarda ${i + 1}`))
    const wrapper = mountPanel({ npcs: many })
    await openTab(wrapper, 'npcs')
    await wrapper.find('input[aria-label="Buscar nos NPCs"]').setValue('mara')
    expect(wrapper.find('[data-testid="pieces-npcs"]').findAll('li').map((li) => li.text())).toEqual([expect.stringContaining('Dona Mara')])
  })

  test('o jogador não vê a aba de NPCs (nem a do bestiário)', () => {
    const wrapper = mountPanel({ isMaster: false })
    expect(wrapper.find('[data-testid="pieces-tab-npcs"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="pieces-tab-bestiary"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="pieces-npcs"]').exists()).toBe(false)
  })
})
