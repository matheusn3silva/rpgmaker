// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import PiecesPanel from '@/components/table/PiecesPanel.vue'
import { emptyNpc } from '@/domain/npc'
import type { Npc } from '@/types/npc.types'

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
  world: null,
  system: { id: 1, key: 'RPGMAKER', name: 'RPG Maker', official: true },
  systemSheet: {},
  onBoard: 0,
  ...extra,
})

function mountPanel(props: Partial<{ isMaster: boolean; npcs: Npc[] | null }> = {}) {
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
    global: { stubs: { RouterLink: true, FloatingPanel: { template: '<div><slot /></div>' } } },
  })
}

describe('PiecesPanel — NPCs', () => {
  test('o Mestre vê os NPCs e coloca um na mesa', async () => {
    const wrapper = mountPanel()
    const section = wrapper.find('[data-testid="pieces-npcs"]')
    expect(section.text()).toContain('Capitão Rhys')
    expect(section.text()).toContain('Capitão da guarda · Importante · Vida 18')
    await section.findAll('button').find((b) => b.text().includes('Colocar'))!.trigger('click')
    expect(wrapper.emitted('place-npc')?.[0]?.[0]).toMatchObject({ id: 3, name: 'Capitão Rhys' })
  })

  test('sem NPCs, avisa onde criar; com mais de 5, dá para buscar', async () => {
    expect(mountPanel({ npcs: [] }).find('[data-testid="pieces-npcs"]').text()).toContain('Nenhum NPC')
    const many = Array.from({ length: 6 }, (_, i) => npc(i + 1, i === 5 ? 'Dona Mara' : `Guarda ${i + 1}`))
    const wrapper = mountPanel({ npcs: many })
    await wrapper.find('input[aria-label="Buscar nos NPCs"]').setValue('mara')
    expect(wrapper.find('[data-testid="pieces-npcs"]').findAll('li').map((li) => li.text())).toEqual([expect.stringContaining('Dona Mara')])
  })

  test('o jogador não vê a seção de NPCs', () => {
    expect(mountPanel({ isMaster: false }).find('[data-testid="pieces-npcs"]').exists()).toBe(false)
  })
})
