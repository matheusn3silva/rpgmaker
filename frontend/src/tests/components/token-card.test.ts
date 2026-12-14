// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import TokenCard from '@/components/table/TokenCard.vue'
import { emptyNpc } from '@/domain/npc'
import type { Npc } from '@/types/npc.types'
import type { BoardToken } from '@/types/table.types'

const base: BoardToken = {
  id: 4,
  sceneId: 1,
  x: 0,
  y: 0,
  size: 1,
  dead: false,
  clone: false,
  vision: null,
  ownerId: 2,
  name: 'Lobo',
  hp: 0,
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
}

function mountCard(token: Partial<BoardToken> = {}, props: Partial<{ isMaster: boolean; canControl: boolean; showHp: boolean }> = {}) {
  return mount(TokenCard, {
    props: { token: { ...base, ...token }, ownerName: 'Mestre', isMine: true, canControl: true, showHp: true, isMaster: true, ...props },
    global: { stubs: { RouterLink: true } },
  })
}

describe('TokenCard — morte', () => {
  test('sem Vida, o Mestre vê "Morreu?" e confirma', async () => {
    const wrapper = mountCard()
    expect(wrapper.text()).toContain('Sem Vida. Morreu?')
    await wrapper.findAll('button').find((b) => b.text() === 'Morreu')!.trigger('click')
    expect(wrapper.emitted('death')).toEqual([[true]])
  })

  test('com Vida, o aviso não aparece', () => {
    expect(mountCard({ hp: 4 }).text()).not.toContain('Morreu?')
  })

  test('o jogador não decide a morte', () => {
    const wrapper = mountCard({}, { isMaster: false })
    expect(wrapper.text()).not.toContain('Morreu?')
  })

  test('morta: selo "Morto", nome riscado, sem editar a Vida; o Mestre pode reviver', async () => {
    const wrapper = mountCard({ dead: true })
    expect(wrapper.find('[data-testid="dead-badge"]').text()).toContain('Morto')
    expect(wrapper.text()).toContain('Morreu nesta sessão.')
    expect(wrapper.find('button[aria-label="Aumentar Vida"]').exists()).toBe(false)
    expect(wrapper.find('form[aria-label="Dano ou cura"]').exists()).toBe(false)
    await wrapper.findAll('button').find((b) => b.text() === 'Reviver')!.trigger('click')
    expect(wrapper.emitted('death')).toEqual([[false]])
  })

  test('o jogador vê que a peça morreu, sem o botão', () => {
    const wrapper = mountCard({ dead: true }, { isMaster: false, canControl: false, showHp: false })
    expect(wrapper.text()).toContain('Morreu nesta sessão.')
    expect(wrapper.findAll('button').some((b) => b.text() === 'Reviver')).toBe(false)
  })
})

describe('TokenCard — combate', () => {
  test('o combate fica na Ficha: o cartão mostra os efeitos como ícones e o botão Combate', async () => {
    const wrapper = mountCard({
      hp: 4,
      effects: [{ id: 'e1', name: 'Sangrando', kind: 'DEBUFF', icon: 'bleed', maxHp: 0, maxSpark: 0, test: null, perTurn: -3, turns: 3 }],
    })
    expect(wrapper.find('form[aria-label="Dano ou cura"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="effect-e1"]').attributes('data-tip')).toBe('Sangrando - 3 turnos')
    await wrapper.get('[data-testid="token-open-combat"]').trigger('click')
    expect(wrapper.emitted('combat')).toHaveLength(1)
  })

  test('o botão Combate aparece para todos (qualquer um dá dano, cura e efeitos)', () => {
    const wrapper = mountCard({ hp: 4 }, { isMaster: false, canControl: false, showHp: false })
    expect(wrapper.find('[data-testid="token-open-combat"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Nenhum efeito.')
  })
})

describe('TokenCard — tamanho', () => {
  test('− e + mudam o lado da peça, dentro de 1 a 5', async () => {
    const wrapper = mountCard({ size: 2, hp: 5 })
    expect(wrapper.text()).toContain('2 × 2 casas')
    await wrapper.find('button[aria-label="Aumentar a peça"]').trigger('click')
    await wrapper.find('button[aria-label="Diminuir a peça"]').trigger('click')
    expect(wrapper.emitted('update')).toEqual([[{ size: 3 }], [{ size: 1 }]])
    expect(mountCard({ size: 1 }).find('button[aria-label="Diminuir a peça"]').attributes('disabled')).toBeDefined()
    expect(mountCard({ size: 5 }).find('button[aria-label="Aumentar a peça"]').attributes('disabled')).toBeDefined()
  })

  test('quem não controla a peça não muda o tamanho', () => {
    expect(mountCard({}, { canControl: false, isMaster: false }).find('button[aria-label="Aumentar a peça"]').exists()).toBe(false)
  })
})

describe('TokenCard — cópias', () => {
  const iris = {
    id: 9,
    name: 'Iris',
    photoUrl: null,
    level: 2,
    kind: 'PERSONAGEM',
    class: { id: 1, name: 'Lumen', archetype: 'LUMEN' },
  } as unknown as BoardToken['character']

  test('qualquer peça que a pessoa controla pode ser duplicada (criatura ou personagem)', async () => {
    const creature = mountCard({ hp: 4 })
    await creature.findAll('button').find((b) => b.text() === 'Duplicar')!.trigger('click')
    expect(creature.emitted('duplicate')).toHaveLength(1)
    const character = mountCard({ hp: 4, character: iris }, { isMaster: false })
    expect(character.findAll('button').some((b) => b.text() === 'Duplicar')).toBe(true)
  })

  test('quem não controla a peça não duplica', () => {
    const wrapper = mountCard({ hp: 4 }, { isMaster: false, canControl: false })
    expect(wrapper.findAll('button').some((b) => b.text() === 'Duplicar')).toBe(false)
  })

  test('a cópia de um personagem aparece como "Cópia"', () => {
    expect(mountCard({ hp: 4, character: iris, clone: true, name: 'Iris 2' }).text()).toContain('Cópia · ')
    expect(mountCard({ hp: 4, character: iris }).text()).not.toContain('Cópia')
  })
})

describe('TokenCard — visão na névoa', () => {
  test('o Mestre escolhe a visão nos botões prontos; o texto mostra casas e metros', async () => {
    const wrapper = mountCard({ hp: 4, vision: 6 })
    expect(wrapper.get('[data-testid="token-vision-label"]').text()).toBe('6 casas (9 m)')
    expect(wrapper.get('[data-testid="token-vision-6"]').attributes('aria-pressed')).toBe('true')
    await wrapper.get('[data-testid="token-vision-12"]').trigger('click')
    await wrapper.get('[data-testid="token-vision-none"]').trigger('click')
    expect(wrapper.emitted('update')).toEqual([[{ vision: 12 }], [{ vision: null }]])
  })

  test('outro valor no campo: vale de 1 a 60; fora disso o campo volta ao que era', async () => {
    const wrapper = mountCard({ hp: 4, vision: 15 })
    const input = wrapper.get<HTMLInputElement>('[data-testid="token-vision-custom"]')
    // 15 não é uma escolha pronta: aparece no campo
    expect(input.element.value).toBe('15')
    await input.setValue('30')
    await input.setValue('99')
    expect(input.element.value).toBe('15')
    expect(wrapper.emitted('update')).toEqual([[{ vision: 30 }]])
  })

  test('passar o mouse numa escolha mostra a prévia no mapa; sair apaga', async () => {
    const wrapper = mountCard({ hp: 4 })
    await wrapper.get('[data-testid="token-vision-8"]').trigger('mouseenter')
    await wrapper.get('[role="group"]').trigger('mouseleave')
    expect(wrapper.emitted('preview-vision')).toEqual([[8], [undefined]])
    expect(wrapper.emitted('update')).toBeUndefined()
  })

  test('sem visão própria: "Só a peça" escolhido', () => {
    const wrapper = mountCard({ hp: 4 })
    expect(wrapper.get('[data-testid="token-vision-label"]').text()).toBe('Só a peça')
    expect(wrapper.get('[data-testid="token-vision-none"]').attributes('aria-pressed')).toBe('true')
  })

  test('o jogador não vê o controle de visão', () => {
    expect(mountCard({ hp: 4 }, { isMaster: false }).find('[data-testid="token-vision"]').exists()).toBe(false)
  })
})

describe('TokenCard — NPC do Mestre', () => {
  const npcToken = { name: 'Capitão Rhys', hp: 18, maxHp: 18, npc: { id: 3, imageUrl: null } }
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
    world: null,
    system: { id: 1, key: 'RPGMAKER', name: 'RPG Maker', official: true },
    systemSheet: {},
    onBoard: 1,
    secrets: ['Trabalha para a Ordem'],
    attacks: [{ name: 'Sabre', damage: '1d8', effect: '' }],
  }

  test('o Mestre vê a ficha de NPC e rola o dano do ataque', async () => {
    const wrapper = mount(TokenCard, {
      props: { token: { ...base, ...npcToken }, npc: rhys, ownerName: 'Mestre', isMine: true, canControl: true, showHp: true, isMaster: true },
      global: { stubs: { RouterLink: true } },
    })
    expect(wrapper.text()).toContain('NPC · Capitão da guarda')
    const sheet = wrapper.find('[data-testid="token-npc-sheet"]')
    expect(sheet.text()).toContain('Trabalha para a Ordem')
    expect(sheet.find('[data-testid="npc-numbers"]').text()).toContain('DES 13')
    await sheet.findAll('button').find((b) => b.text().includes('Sabre'))!.trigger('click')
    expect(wrapper.emitted('attack')).toEqual([[rhys.attacks[0]]])
  })

  test('fora do RPG Maker: a ficha de NPC do sistema no lugar da do PDF; Atributos e Perícias rolam o teste', async () => {
    const shade: Npc = {
      ...rhys,
      system: { id: 7, key: null, name: 'Horror', official: false },
      systemSheet: { agi: 15, def: 12 },
      notes: 'Some na luz',
    }
    const npcFields = [
      { id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' as const },
      { id: 'def', label: 'Defesa', type: 'NUMERO' as const },
    ]
    const wrapper = mount(TokenCard, {
      props: { token: { ...base, ...npcToken }, npc: shade, npcFields, ownerName: 'Mestre', isMine: true, canControl: true, showHp: true, isMaster: true },
      global: { stubs: { RouterLink: true } },
    })
    const sheet = wrapper.find('[data-testid="token-npc-sheet"]')
    // A parte do PDF (segredos, DES) não aparece; as notas e os ataques continuam
    expect(sheet.text()).not.toContain('Trabalha para a Ordem')
    expect(sheet.text()).not.toContain('DES 13')
    expect(sheet.text()).toContain('Some na luz')
    const fields = sheet.find('[data-testid="npc-system-fields"]')
    expect(fields.text()).toContain('Defesa')
    expect(fields.text()).toContain('12')
    // Só o Atributo vira botão (o Número não rola)
    const buttons = fields.findAll('button')
    expect(buttons).toHaveLength(1)
    await buttons[0]!.trigger('click')
    expect(wrapper.emitted('roll-field')).toEqual([['agi']])
  })

  test('o jogador vê só "NPC", sem a ficha', () => {
    const wrapper = mount(TokenCard, {
      props: { token: { ...base, ...npcToken }, npc: null, ownerName: 'Mestre', isMine: false, canControl: false, showHp: false, isMaster: false },
      global: { stubs: { RouterLink: true } },
    })
    expect(wrapper.text()).toContain('NPC')
    expect(wrapper.find('[data-testid="token-npc-sheet"]').exists()).toBe(false)
  })
})
