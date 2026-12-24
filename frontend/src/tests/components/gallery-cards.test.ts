import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import NpcCard from '@/components/npc/NpcCard.vue'
import CreatureCard from '@/components/bestiary/CreatureCard.vue'
import { emptyNpc } from '@/domain/npc'
import type { Creature } from '@/types/creature.types'
import type { Npc } from '@/types/npc.types'

const page = { template: '<div/>' }
const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/npcs/:id', name: 'npc-edit', component: page },
    { path: '/bestiary/:id', name: 'creature-edit', component: page },
    { path: '/:pathMatch(.*)*', component: page },
  ],
})

const rhys: Npc = {
  ...emptyNpc('IMPORTANTE'),
  id: 3,
  name: 'Capitão Rhys',
  occupation: 'Capitão da guarda',
  personality: 'Desconfiado',
  imageUrl: null,
  maxHp: 18,
  movement: 8,
  dexterity: 13,
  category: 'VILAO',
  world: { id: 2, name: 'Vael' },
  system: { id: 1, key: 'RPGMAKER', name: 'RPG Maker', official: true },
  systemSheet: {},
  onBoard: 2,
  motivation: 'Proteger a filha a qualquer custo',
  relation: 'HOSTIL',
}

const wolf: Creature = {
  id: 5,
  name: 'Lobo da Neblina',
  maxHp: 14,
  dexterity: 12,
  notes: '',
  imageUrl: '/uploads/lobo.png',
  world: null,
  onBoard: 0,
  kind: 'CHEFE',
  description: 'Caça em bando na neblina.',
  storyRole: '',
  physicalDefense: 11,
  supernaturalDefense: null,
  movement: 9,
  hitValue: null,
  pulses: 2,
  emberPulses: 0,
  attacks: [],
  abilities: [],
  effects: [],
}

const mountNpc = (over: Partial<Npc> = {}) => mount(NpcCard, { props: { npc: { ...rhys, ...over } }, global: { plugins: [router] } })
const mountCreature = (over: Partial<Creature> = {}) =>
  mount(CreatureCard, { props: { creature: { ...wolf, ...over } }, global: { plugins: [router] } })

describe('NpcCard (galeria dos NPCs)', () => {
  it('mostra o nome, a ocupação com o tipo, a motivação, a Vida, as peças e o mundo; abre a edição', () => {
    const card = mountNpc()
    expect(card.text()).toContain('Capitão Rhys')
    expect(card.text()).toContain('Capitão da guarda · Importante')
    expect(card.get('[data-testid="npc-excerpt"]').text()).toBe('Proteger a filha a qualquer custo')
    expect(card.text()).toContain('Hostil')
    expect(card.get('[data-testid="npc-on-board"]').text()).toContain('2')
    expect(card.find('[data-testid="npc-world"]').exists()).toBe(true)
    expect(card.get('h3 a').attributes('href')).toBe('/npcs/3')
  })

  it('a categoria pinta o selo, a borda e a faixa: Vilão vermelho, Aliado azul, Neutro âmbar', () => {
    const villain = mountNpc()
    expect(villain.get('[data-testid="npc-badge"]').text()).toBe('Vilão')
    expect(villain.get('[data-testid="npc-badge"]').classes()).toContain('text-npc-villain')
    expect(villain.get('article').classes()).toContain('border-npc-villain/45')
    expect(villain.find('.bg-npc-villain').exists()).toBe(true)

    expect(mountNpc({ category: 'ALIADO' }).get('[data-testid="npc-badge"]').classes()).toContain('text-npc-ally')
    expect(mountNpc({ category: 'NEUTRO' }).get('[data-testid="npc-badge"]').classes()).toContain('text-npc-neutral')
  })

  it('sem imagem, a máscara na cor da categoria; fora do RPG Maker, o nome do sistema no lugar do tipo', () => {
    const card = mountNpc({ system: { id: 9, key: null, name: 'Sombras', official: false }, occupation: '' })
    expect(card.find('[data-testid="npc-portrait"] img').exists()).toBe(false)
    expect(card.find('[data-testid="npc-portrait"] svg').exists()).toBe(true)
    expect(card.text()).toContain('Sombras')
    expect(card.text()).not.toContain('Hostil')
  })
})

describe('CreatureCard (galeria do bestiário)', () => {
  it('foto mais baixa (4:3), o tipo no selo, a descrição e os números', () => {
    const card = mountCreature()
    expect(card.get('[data-testid="creature-portrait"]').classes()).toContain('aspect-[4/3]')
    expect(card.get('[data-testid="creature-portrait"] img').attributes('src')).toBe('/uploads/lobo.png')
    expect(card.get('[data-testid="creature-badge"]').text()).toBe('Chefão')
    expect(card.get('[data-testid="creature-badge"]').classes()).toContain('text-danger')
    expect(card.get('[data-testid="creature-excerpt"]').text()).toBe('Caça em bando na neblina.')
    expect(card.text()).toContain('14')
    expect(card.get('h3 a').attributes('href')).toBe('/bestiary/5')
  })

  it('sem descrição, as notas; sem nada, um aviso discreto; fora das mesas, sem o contador', () => {
    expect(mountCreature({ description: '', notes: 'Foge com fogo' }).get('[data-testid="creature-excerpt"]').text()).toBe('Foge com fogo')
    const empty = mountCreature({ description: '', notes: '' })
    expect(empty.get('[data-testid="creature-excerpt"]').text()).toBe('Sem descrição ainda.')
    expect(empty.find('[data-testid="creature-on-board"]').exists()).toBe(false)
  })
})
