// @vitest-environment jsdom
import { describe, expect, test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import SheetPanel from '@/components/table/SheetPanel.vue'
import { emptyNpc } from '@/domain/npc'
import type { Creature } from '@/types/creature.types'
import type { Npc } from '@/types/npc.types'
import type { TableSheet } from '@/types/play.types'
import type { BoardToken } from '@/types/table.types'

vi.mock('@/api/proficiencies.api', () => ({ proficienciesApi: { getAll: vi.fn() } }))

const token: BoardToken = {
  id: 4,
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
  character: null,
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

function sheet(systemSheet?: TableSheet['systemSheet']): TableSheet {
  return {
    tokenId: 4,
    characterId: 9,
    name: 'Iris',
    level: 0,
    photoUrl: null,
    className: 'Lumen',
    archetype: 'LUMEN',
    attributes: null,
    status: null,
    derived: null,
    proficiencies: [],
    skills: [],
    macros: [],
    inventory: '',
    systemSheet,
  }
}

const SYSTEM_SHEET = {
  fields: [
    { id: 'fur', label: 'Furtividade', type: 'PERICIA' as const },
    { id: 'san', label: 'Sanidade', type: 'RECURSO' as const },
    { id: 'def', label: 'Defesa', type: 'NUMERO' as const },
    { id: 'ant', label: 'Antecedente', type: 'TEXTO' as const },
  ],
  values: { fur: 45, san: { current: 40, max: 50 }, def: 12 },
}

function mountPanel(s: TableSheet) {
  return mount(SheetPanel, {
    global: { stubs: { RouterLink: true } },
    props: {
      options: [token],
      others: [],
      token,
      fullSheet: true,
      canControl: true,
      showHp: true,
      combatBusy: false,
      sheet: s,
      loading: false,
      rolling: false,
      testRule: 'D100_ABAIXO',
      tokenId: 4,
    },
  })
}

/** Criatura do Mestre (ou personagem de outra pessoa): a Ficha só com o Combate. */
function mountOther(over: Partial<BoardToken> = {}, props: Partial<{ canControl: boolean; showHp: boolean }> = {}) {
  const wolf: BoardToken = { ...token, id: 9, name: 'Lobo', ownerId: 1, character: null, spark: null, maxSpark: null, embers: null, maxEmbers: null, ...over }
  return mount(SheetPanel, {
    global: { stubs: { RouterLink: true } },
    props: {
      options: [token],
      others: [wolf],
      token: wolf,
      fullSheet: false,
      canControl: false,
      showHp: false,
      combatBusy: false,
      sheet: null,
      loading: false,
      rolling: false,
      testRule: 'D20_TABELA',
      tokenId: 9,
      tab: 'sheet' as const,
      ...props,
    },
  })
}

describe('SheetPanel — ficha do sistema', () => {
  test('sem campos próprios, a seção não aparece', () => {
    expect(mountPanel(sheet()).find('[data-testid="system-sheet"]').exists()).toBe(false)
    expect(mountPanel(sheet({ fields: [], values: {} })).find('[data-testid="system-sheet"]').exists()).toBe(false)
  })

  test('mostra os grupos com os valores', () => {
    const section = mountPanel(sheet(SYSTEM_SHEET)).get('[data-testid="system-sheet"]')
    const text = section.text()
    expect(text).toContain('Perícias')
    expect(text).toContain('Furtividade')
    expect(text).toContain('45')
    expect(text).toContain('40 / 50')
    expect(text).toContain('Defesa')
    expect(text).toContain('12')
    expect(text).toContain('Antecedente')
    expect(text).toContain('—')
  })

  test('tocar numa perícia do sistema rola o teste com o modo escolhido (e volta para Normal)', async () => {
    const wrapper = mountPanel(sheet(SYSTEM_SHEET))
    await wrapper.get('[role="radio"][aria-checked="false"]').trigger('click') // Vantagem
    const button = wrapper.findAll('[data-testid="system-sheet"] button').find((b) => b.text().includes('Furtividade'))!
    await button.trigger('click')
    await button.trigger('click')
    expect(wrapper.emitted('roll-field')).toEqual([
      ['fur', 'VANTAGEM'],
      ['fur', 'NORMAL'],
    ])
  })

  test('Marcador e Marcas mudam com toques; a Escolha só aparece', async () => {
    const wrapper = mountPanel(
      sheet({
        fields: [
          { id: 'insp', label: 'Inspiração', type: 'MARCADOR' },
          { id: 'morte', label: 'Morte', type: 'MARCAS', marks: 3 },
          { id: 'alin', label: 'Alinhamento', type: 'ESCOLHA', options: ['Leal', 'Caótico'] },
        ],
        values: { insp: true, morte: 2, alin: 'Caótico' },
      }),
    )
    const section = wrapper.get('[data-testid="system-sheet"]')
    expect(section.text()).toContain('Marcadores')
    expect(section.text()).toContain('Caótico')
    const check = section.get('[data-testid="sheet-check-insp"]')
    expect(check.attributes('aria-pressed')).toBe('true')
    await check.trigger('click')
    const marks = section.get('[data-testid="sheet-marks-morte"]')
    expect(marks.findAll('[aria-pressed="true"]')).toHaveLength(2)
    await marks.get('[data-testid="mark-3"]').trigger('click') // marca a terceira
    await marks.get('[data-testid="mark-2"]').trigger('click') // a última marcada: desmarca
    expect(wrapper.emitted('sheet-resource')).toEqual([
      ['insp', 0],
      ['morte', 3],
      ['morte', 1],
    ])
  })

  test('− e + no recurso avisam o novo valor', async () => {
    const wrapper = mountPanel(sheet(SYSTEM_SHEET))
    await wrapper.get('[aria-label="Diminuir Sanidade"]').trigger('click')
    await wrapper.get('[aria-label="Aumentar Sanidade"]').trigger('click')
    expect(wrapper.emitted('sheet-resource')).toEqual([
      ['san', 39],
      ['san', 41],
    ])
  })
})

describe('SheetPanel — seções da ficha do sistema', () => {
  test('com seções, mostra os campos de cada uma na ordem do dono (sem os grupos por tipo)', () => {
    const wrapper = mountPanel(
      sheet({
        fields: [
          { id: 'combate', label: 'Combate', type: 'SECAO' },
          { id: 'def', label: 'Defesa', type: 'NUMERO' },
          { id: 'fur', label: 'Furtividade', type: 'PERICIA' },
          { id: 'magias', label: 'Magias', type: 'SECAO' },
          { id: 'san', label: 'Sanidade', type: 'RECURSO' },
        ],
        values: { fur: 45, def: 12, san: { current: 4, max: 5 } },
      }),
    )
    const combat = wrapper.get('[data-testid="system-section-combate"]').text()
    expect(combat).toContain('Combate')
    expect(combat.indexOf('Defesa')).toBeLessThan(combat.indexOf('Furtividade'))
    expect(wrapper.get('[data-testid="system-section-magias"]').text()).toContain('Sanidade')
    expect(wrapper.get('[data-testid="system-sheet"]').text()).not.toContain('Perícias')
  })
})

describe('SheetPanel — Calculado e Rolagem', () => {
  test('o Calculado mostra a conta feita; tocar na Rolagem rola sem gastar a vantagem escolhida', async () => {
    const wrapper = mountPanel({
      ...sheet({
        fields: [
          { id: 'agi', label: 'Agilidade (AGI)', type: 'ATRIBUTO' },
          { id: 'mod', label: 'Mod. AGI', type: 'CALCULADO', formula: '({AGI} - 10) / 2' },
          { id: 'atq', label: 'Ataque', type: 'ROLAGEM', formula: '1d20 + {Mod. AGI}' },
          { id: 'soco', label: 'Soco', type: 'ROLAGEM', formula: '1d4 + {FOR}' },
        ],
        values: { agi: 14 },
      }),
      attributes: { strength: 12, dexterity: 10, constitution: 10, intelligence: 10, education: 10, presence: 10, size: 10, power: 10 },
    })
    const section = wrapper.get('[data-testid="system-sheet"]')
    expect(section.text()).toContain('Mod. AGI')
    expect(section.text()).toContain('2')
    expect(wrapper.get('[data-testid="sheet-roll-atq"]').text()).toContain('1d20+2')
    expect(wrapper.get('[data-testid="sheet-roll-soco"]').text()).toContain('1d4+12')

    await wrapper.get('[role="radio"][aria-checked="false"]').trigger('click') // Vantagem
    await wrapper.get('[data-testid="sheet-roll-atq"]').trigger('click')
    const agi = wrapper.findAll('[data-testid="system-sheet"] button').find((b) => b.text().includes('Agilidade'))!
    await agi.trigger('click')
    expect(wrapper.emitted('roll-field')).toEqual([
      ['atq', 'NORMAL'],
      ['agi', 'VANTAGEM'],
    ])
  })
})

describe('SheetPanel — Listas', () => {
  test('mostra as linhas e cada coluna Rolagem rola a sua linha', async () => {
    const wrapper = mountPanel(
      sheet({
        fields: [
          { id: 'agi', label: 'Agilidade (AGI)', type: 'ATRIBUTO' },
          {
            id: 'armas',
            label: 'Armas',
            type: 'LISTA',
            columns: [
              { id: 'nome', label: 'Nome', type: 'TEXTO' },
              { id: 'dano', label: 'Dano', type: 'ROLAGEM' },
              { id: 'alc', label: 'Alcance', type: 'NUMERO' },
            ],
          },
        ],
        values: { agi: 2, armas: [{ nome: 'Espada', dano: '1d8 + {AGI}', alc: 1 }, { alc: 20 }] },
      }),
    )
    const first = wrapper.get('[data-testid="sheet-list-armas-0"]')
    expect(first.text()).toContain('Espada')
    expect(first.text()).toContain('Alcance: 1')
    expect(first.get('[data-testid="list-roll-armas-0-dano"]').text()).toContain('1d8+2')
    expect(wrapper.get('[data-testid="sheet-list-armas-1"]').text()).toContain('Armas 2')
    expect(wrapper.find('[data-testid="list-roll-armas-1-dano"]').exists()).toBe(false)

    await first.get('[data-testid="list-roll-armas-0-dano"]').trigger('click')
    expect(wrapper.emitted('roll-list')).toEqual([['armas', 0, 'dano']])
  })
})

describe('SheetPanel — abas Atributos, Habilidades e Inventário', () => {
  const withStatus: TableSheet = {
    ...sheet(),
    status: { vitality: 10, spark: 5, embers: 1, soul: 120, movement: 8 },
    derived: { damageBonus: null },
    macros: [{ id: 3, name: 'Espada', formula: '1d20+3' }],
    inventory: 'Corda',
  }

  test('no alto, o Movimento (sem barra); na aba Atributos, a Alma e o Dano Extra', () => {
    const wrapper = mountPanel(withStatus)
    expect(wrapper.get('[data-testid="sheet-movement"]').text()).toContain('Movimento8')
    expect(wrapper.get('[data-testid="sheet-tab-sheet"]').attributes('aria-selected')).toBe('true')
    expect(wrapper.text()).toContain('Alma')
    expect(wrapper.text()).toContain('Dano Extra')
    expect(wrapper.text()).toContain('Editar máximos')
  })

  test('as abas trocam o conteúdo e avisam a Mesa (o atalho H/I abre a aba pelo v-model)', async () => {
    const wrapper = mountPanel(withStatus)
    await wrapper.get('[data-testid="sheet-tab-skills"]').trigger('click')
    expect(wrapper.emitted('update:tab')).toEqual([['skills']])
    await wrapper.setProps({ tab: 'skills' })
    expect(wrapper.find('[data-testid="sheet-skills"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Rolagens prontas')
    expect(wrapper.text()).not.toContain('Editar máximos')
    // A rolagem pronta sobe pela Ficha
    await wrapper.get('button[title="Rolar 1d20+3"]').trigger('click')
    expect(wrapper.emitted('roll-macro')).toEqual([[3]])

    await wrapper.setProps({ tab: 'inventory' })
    const textarea = wrapper.get('[data-testid="sheet-inventory"] textarea')
    expect((textarea.element as HTMLTextAreaElement).value).toBe('Corda')
    // O texto é salvo ao sair da aba, com a peça certa
    await textarea.setValue('Corda e lanterna')
    await textarea.trigger('input')
    await wrapper.setProps({ tab: 'sheet' })
    const saved = wrapper.emitted('save-inventory')!
    expect(saved[0]!.slice(0, 2)).toEqual([4, 'Corda e lanterna'])
  })

  test('o seu personagem tem as quatro abas, com o Combate depois do Inventário', () => {
    const tabs = mountPanel(withStatus).findAll('[role="tab"]').map((t) => t.text())
    expect(tabs).toEqual(['Ficha', 'Habilidades', 'Inventário', 'Combate'])
  })

  test('criatura (ou personagem de outro): só a aba Combate, com dano, cura e efeitos', async () => {
    const wrapper = mountOther()
    expect(wrapper.findAll('[role="tab"]')).toHaveLength(0)
    expect(wrapper.get('[data-testid="sheet-combat-title"]').text()).toBe('Combate')
    expect(wrapper.get('[data-testid="sheet-hero"]').text()).toContain('Lobo')
    // A Vida do Lobo é segredo: sem barra; mesmo assim, o dano vai
    expect(wrapper.text()).not.toContain('Vida')
    await wrapper.get('[data-testid="hit-amount"]').setValue('3')
    await wrapper.get('form[aria-label="Dano ou cura"]').trigger('submit')
    expect(wrapper.emitted('hit')).toEqual([[{ kind: 'DANO', amount: 3, damageType: 'FISICO' }]])
    // Escudo é só de quem controla a peça
    expect(wrapper.find('[data-testid="shield-row"]').exists()).toBe(false)
  })

  test('na aba Combate do Mestre, o escudo da criatura muda pela Ficha', async () => {
    const wrapper = mountOther({}, { canControl: true, showHp: true })
    await wrapper.get('button[aria-label="Aumentar escudo"]').trigger('click')
    expect(wrapper.emitted('update')).toEqual([[{ shield: token.shield + 1 }]])
  })

  test('sistema sem Atributos: a primeira aba se chama Ficha', () => {
    expect(mountPanel(sheet()).get('[data-testid="sheet-tab-sheet"]').text()).toBe('Ficha')
    expect(mountPanel({ ...sheet(), attributes: { strength: 10, dexterity: 10, constitution: 10, intelligence: 10, education: 10, presence: 10, size: 10, power: 10 } }).get('[data-testid="sheet-tab-sheet"]').text()).toBe('Atributos')
  })
})

describe('SheetPanel — tudo da peça na Ficha (o cartão solto saiu em 2026-12-14)', () => {
  const wolf: BoardToken = { ...token, id: 9, name: 'Lobo', ownerId: 1, hp: 6, maxHp: 10, spark: null, maxSpark: null, embers: null, maxEmbers: null, creature: { id: 5, imageUrl: null } }
  const lobo: Creature = {
    id: 5,
    name: 'Lobo',
    maxHp: 10,
    dexterity: 12,
    notes: '',
    imageUrl: null,
    world: null,
    onBoard: 1,
    kind: 'MONSTRO',
    description: '',
    storyRole: '',
    physicalDefense: 11,
    supernaturalDefense: null,
    movement: 9,
    hitValue: 12,
    pulses: 1,
    emberPulses: 0,
    attacks: [{ name: 'Mordida', hit: null, damage: '1d6', effect: '' }],
    abilities: [],
    effects: [],
  }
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
    world: null,
    system: { id: 1, key: 'RPGMAKER', name: 'RPG Maker', official: true },
    systemSheet: {},
    onBoard: 1,
    attacks: [{ name: 'Sabre', hit: null, damage: '1d8', effect: '' }],
  }

  function mountMaster(piece: BoardToken, extra: Record<string, unknown> = {}) {
    return mount(SheetPanel, {
      global: { stubs: { RouterLink: true } },
      props: {
        options: [piece],
        others: [],
        token: piece,
        fullSheet: false,
        canControl: true,
        showHp: true,
        combatBusy: false,
        sheet: null,
        loading: false,
        rolling: false,
        testRule: 'D20_TABELA',
        tokenId: piece.id,
        tab: 'sheet' as const,
        isMaster: true,
        isMine: true,
        ...extra,
      },
    })
  }

  test('criatura do bestiário (Mestre): abas Ficha e Combate; o ataque rola pela Ficha', async () => {
    const wrapper = mountMaster(wolf, { creature: lobo })
    expect(wrapper.findAll('[role="tab"]').map((t) => t.text())).toEqual(['Ficha', 'Combate'])
    const sheetView = wrapper.get('[data-testid="sheet-creature"]')
    await sheetView.findAll('button').find((b) => b.text().includes('Mordida'))!.trigger('click')
    // O ataque sem Acerto próprio vai com o Valor de Acerto da ficha
    expect(wrapper.emitted('attack')).toEqual([[{ ...lobo.attacks[0], hit: 12 }]])
    expect(sheetView.get('[data-testid="combat-numbers"]').text()).toContain('Def. Física 11 (−3 de dano)')
    // Na aba Combate, o dano e a cura
    await wrapper.setProps({ tab: 'combat' })
    expect(wrapper.find('form[aria-label="Dano ou cura"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="sheet-creature"]').exists()).toBe(false)
  })

  test('NPC do Mestre: a ficha de NPC na aba Ficha, com a ocupação no topo', async () => {
    const piece = { ...wolf, name: 'Capitão Rhys', creature: null, npc: { id: 3, imageUrl: null } }
    const wrapper = mountMaster(piece, { npc: rhys })
    expect(wrapper.get('[data-testid="sheet-hero"]').text()).toContain('NPC · Capitão da guarda')
    const sheetView = wrapper.get('[data-testid="sheet-npc"]')
    await sheetView.findAll('button').find((b) => b.text().includes('Sabre'))!.trigger('click')
    expect(wrapper.emitted('attack')).toEqual([[rhys.attacks[0]]])
  })

  test('NPC Importante com Pulso: Usar gasta o custo; Aprimorar só com Pulso de Brasa sobrando', async () => {
    const grito = { name: 'Grito', hit: 13, effect: '2d6 de medo', cost: 2, upgradeCost: 1, upgrade: 'Em área' }
    const npc: Npc = { ...rhys, physicalDefense: 9, supernaturalDefense: 3, hitValue: 12, pulses: 3, emberPulses: 1, abilities: [grito] }
    const piece = { ...wolf, name: 'Capitão Rhys', creature: null, npc: { id: 3, imageUrl: null }, pulses: { used: 0, max: 3 }, emberPulses: { used: 1, max: 1 } }
    const wrapper = mountMaster(piece, { npc })
    const sheetView = wrapper.get('[data-testid="sheet-npc"]')
    expect(sheetView.get('[data-testid="combat-numbers"]').text()).toContain('Def. Sobrenatural 3 (−1 de dano)')
    const ability = sheetView.get('[data-testid="combat-ability"]')
    expect(ability.text()).toContain('Custo: 2 Pulsos')
    expect(ability.text()).toContain('Aprimoramento com Pulso de Brasa')
    await ability.findAll('button').find((b) => b.text() === 'Usar')!.trigger('click')
    expect(wrapper.emitted('ability')).toEqual([[grito, false]])
    // O Pulso de Brasa já foi gasto: Aprimorar fica desligado
    expect(ability.get('[data-testid="combat-ability-upgrade"]').attributes('disabled')).toBeDefined()
    // Recuperar zera os usos
    await sheetView.findAll('button').find((b) => b.text().includes('Recuperar'))!.trigger('click')
    expect(wrapper.emitted('update')).toEqual([[{ pulsesUsed: 0, emberPulsesUsed: 0 }]])
  })

  test('criatura avulsa (sem ficha): só o Combate', () => {
    const wrapper = mountMaster({ ...wolf, creature: null })
    expect(wrapper.findAll('[role="tab"]')).toHaveLength(0)
    expect(wrapper.get('[data-testid="sheet-combat-title"]').text()).toBe('Combate')
  })

  test('ações da peça no topo: tamanho, centralizar, duplicar e tirar', async () => {
    const wrapper = mountMaster({ ...wolf, size: 2 }, { creature: lobo })
    const actions = wrapper.get('[data-testid="sheet-token-actions"]')
    expect(actions.get('[data-testid="sheet-token-size"]').text()).toContain('2 × 2')
    await actions.get('button[aria-label="Aumentar a peça"]').trigger('click')
    await actions.get('button[aria-label="Diminuir a peça"]').trigger('click')
    expect(wrapper.emitted('update')).toEqual([[{ size: 3 }], [{ size: 1 }]])
    await actions.get('[data-testid="sheet-token-center"]').trigger('click')
    await actions.get('[data-testid="sheet-token-duplicate"]').trigger('click')
    await actions.get('[data-testid="sheet-token-remove"]').trigger('click')
    expect(wrapper.emitted('center')).toHaveLength(1)
    expect(wrapper.emitted('duplicate')).toHaveLength(1)
    expect(wrapper.emitted('remove')).toHaveLength(1)
    // Nos limites (1 a 5 casas), o botão fica desligado
    const big = mountMaster({ ...wolf, size: 5 }).get('button[aria-label="Aumentar a peça"]')
    expect(big.attributes('disabled')).toBeDefined()
  })

  test('peça de outra pessoa: só centralizar (sem tamanho, duplicar nem tirar)', () => {
    const actions = mountOther().get('[data-testid="sheet-token-actions"]')
    expect(actions.find('[data-testid="sheet-token-center"]').exists()).toBe(true)
    expect(actions.find('button[aria-label="Aumentar a peça"]').exists()).toBe(false)
    expect(actions.find('[data-testid="sheet-token-duplicate"]').exists()).toBe(false)
    expect(actions.find('[data-testid="sheet-token-remove"]').exists()).toBe(false)
  })

  test('morte na aba Combate: sem Vida, o Mestre confirma; morta, o selo "Morto" e Reviver', async () => {
    const wrapper = mountMaster({ ...wolf, hp: 0 }, { creature: lobo, tab: 'combat' })
    expect(wrapper.get('[data-testid="token-death"]').text()).toContain('Sem Vida. Morreu?')
    await wrapper.findAll('button').find((b) => b.text() === 'Morreu')!.trigger('click')
    expect(wrapper.emitted('death')).toEqual([[true]])

    const dead = mountMaster({ ...wolf, hp: 0, dead: true }, { creature: lobo, tab: 'combat' })
    expect(dead.get('[data-testid="dead-badge"]').text()).toContain('Morto')
    await dead.findAll('button').find((b) => b.text() === 'Reviver')!.trigger('click')
    expect(dead.emitted('death')).toEqual([[false]])
  })

  test('o jogador vê que a peça morreu, sem decidir', () => {
    const wrapper = mountOther({ hp: 0, dead: true })
    expect(wrapper.get('[data-testid="token-death"]').text()).toContain('Morreu nesta sessão.')
    expect(wrapper.findAll('button').some((b) => b.text() === 'Reviver')).toBe(false)
  })

  test('sem explicação do teste na tela: as dicas ficam no (i) do cabeçalho', async () => {
    const wrapper = mountPanel(sheet())
    expect(wrapper.text()).not.toContain('Toque num atributo ou perícia')
    expect(wrapper.find('[data-testid="panel-tips"]').exists()).toBe(false)
    await wrapper.get('[data-testid="panel-tips-toggle"]').trigger('click')
    const tips = wrapper.get('[data-testid="panel-tips"]').text()
    expect(tips).toContain('Dois toques')
    expect(tips).toContain('Ctrl+C')
  })
})
