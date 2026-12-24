// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import ResourceBar from '@/components/table/ResourceBar.vue'
import TokenCombat from '@/components/table/TokenCombat.vue'
import type { BoardToken } from '@/types/table.types'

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
  shield: 3,
  effects: [{ id: 'e1', name: 'Cego', kind: 'DEBUFF', icon: 'blind', maxHp: 0, maxSpark: 0, test: 'DESVANTAGEM', perTurn: 0, turns: 2, skipTurn: false }],
}

function mountCombat(props: Partial<{ token: BoardToken; canControl: boolean; showHp: boolean; isMaster: boolean; battle: 'in' | 'out' | null }> = {}) {
  return mount(TokenCombat, { props: { token, canControl: true, showHp: true, ...props } })
}

describe('TokenCombat', () => {
  test('Mestre, com batalha na cena: tira a peça da fila ou põe uma que está fora', async () => {
    const inside = mountCombat({ isMaster: true, battle: 'in' })
    expect(inside.get('[data-testid="token-battle"]').text()).toContain('Na batalha')
    await inside.get('[data-testid="token-battle-toggle"]').trigger('click')
    expect(inside.emitted('battle')).toEqual([[false]])

    const outside = mountCombat({ isMaster: true, battle: 'out' })
    expect(outside.get('[data-testid="token-battle-toggle"]').text()).toBe('Pôr na batalha')
    await outside.get('[data-testid="token-battle-toggle"]').trigger('click')
    expect(outside.emitted('battle')).toEqual([[true]])

    // Sem batalha (ou para o jogador, que recebe null): nada
    expect(mountCombat({ battle: null }).find('[data-testid="token-battle"]').exists()).toBe(false)
  })

  test('dano e cura enviam a quantidade digitada (o dano, com o tipo: Física por padrão)', async () => {
    const wrapper = mountCombat()
    await wrapper.find('input[aria-label="Quantos pontos de dano ou cura"]').setValue('4')
    await wrapper.find('form[aria-label="Dano ou cura"]').trigger('submit')
    expect(wrapper.emitted('hit')).toEqual([[{ kind: 'DANO', amount: 4, damageType: 'FISICO' }]])

    await wrapper.find('input[aria-label="Quantos pontos de dano ou cura"]').setValue('2')
    await wrapper.get('[data-testid="hit-heal"]').trigger('click')
    expect(wrapper.emitted('hit')![1]).toEqual([{ kind: 'CURA', amount: 2 }])
  })

  test('criatura e NPC: escolhe o tipo do dano (qual Defesa desconta); personagem não tem Defesa', async () => {
    const wrapper = mountCombat()
    await wrapper.get('[data-testid="hit-type-SOBRENATURAL"]').trigger('click')
    await wrapper.get('[data-testid="hit-shortcut-5"]').trigger('click')
    await wrapper.get('form[aria-label="Dano ou cura"]').trigger('submit')
    expect(wrapper.emitted('hit')).toEqual([[{ kind: 'DANO', amount: 5, damageType: 'SOBRENATURAL' }]])

    const character = mountCombat({ token: { ...token, character: { id: 9, name: 'Iris', level: 1, photoUrl: null, class: null } } })
    expect(character.find('[data-testid="hit-damage-type"]').exists()).toBe(false)
  })

  test('sem número, os botões ficam desligados', () => {
    const wrapper = mountCombat()
    const dano = wrapper.findAll('button').find((b) => b.text().includes('Dano'))!
    expect(dano.attributes('disabled')).toBeDefined()
  })

  test('escudo: − e + mudam um ponto', async () => {
    const wrapper = mountCombat()
    await wrapper.find('button[aria-label="Aumentar escudo"]').trigger('click')
    await wrapper.find('button[aria-label="Diminuir escudo"]').trigger('click')
    expect(wrapper.emitted('shield')).toEqual([[4], [2]])
  })

  test('os efeitos são ícones: a dica diz o nome e os turnos; tocar mostra os detalhes e "Tirar"', async () => {
    const wrapper = mountCombat()
    const icon = wrapper.get('[data-testid="effect-e1"]')
    expect(icon.attributes('data-tip')).toBe('Cego - 2 turnos')
    // A descrição não fica mais escrita ao lado do nome
    expect(wrapper.text()).not.toContain('Desvantagem nos testes')
    await icon.trigger('click')
    const details = wrapper.get('[data-testid="effect-details"]')
    expect(details.text()).toContain('Desvantagem nos testes')
    await details.findAll('button').find((b) => b.text().includes('Tirar'))!.trigger('click')
    expect(wrapper.emitted('remove-effect')).toEqual([['e1']])
  })

  test('o dano ou a cura por turno fica num selo redondo no canto do ícone', () => {
    const wrapper = mountCombat({ token: { ...token, effects: [{ ...token.effects[0]!, name: 'Veneno', perTurn: -2, turns: 3 }] } })
    expect(wrapper.get('[data-testid="effect-per-turn"]').text()).toBe('−2')
    expect(wrapper.get('[data-testid="effect-e1"]').attributes('data-tip')).toBe('Veneno - 3 turnos')
  })

  test('efeito novo pelo ícone: traz só o nome e o tipo (sem turnos nem dano prontos)', async () => {
    const wrapper = mountCombat()
    await wrapper.get('[data-testid="effect-add"]').trigger('click')
    await wrapper.get('[data-testid="effect-icon-strong"]').trigger('click')
    await wrapper.get('form[aria-label="Novo efeito"]').trigger('submit')
    expect(wrapper.emitted('add-effect')).toEqual([
      [{ name: 'Fortalecido', kind: 'BUFF', icon: 'strong', maxHp: 0, maxSpark: 0, test: null, perTurn: 0, turns: null, skipTurn: false }],
    ])
  })

  test('quem põe o efeito define a duração e o dano por turno', async () => {
    const wrapper = mountCombat()
    await wrapper.get('[data-testid="effect-add"]').trigger('click')
    const form = wrapper.get('form[aria-label="Novo efeito"]')
    await wrapper.get('[data-testid="effect-icon-bleed"]').trigger('click')
    await form.findAll('select')[0]!.setValue('DANO')
    const amount = form.findAll('input').find((i) => i.attributes('max') === '999' && i.attributes('min') === '1')!
    await amount.setValue('4')
    const turns = form.findAll('input').find((i) => i.attributes('placeholder') === 'Até tirar')!
    await turns.setValue('3')
    await form.trigger('submit')
    expect(wrapper.emitted('add-effect')![0]![0]).toMatchObject({ name: 'Sangrando', icon: 'bleed', perTurn: -4, turns: 3 })
  })

  test('"Perde a vez": a chave do efeito novo faz a peça pular o turno na batalha', async () => {
    const wrapper = mountCombat()
    await wrapper.get('[data-testid="effect-add"]').trigger('click')
    await wrapper.get('[data-testid="effect-icon-stun"]').trigger('click')
    const skip = wrapper.get('[data-testid="effect-skip-turn"]')
    expect(skip.attributes('aria-checked')).toBe('false')
    await skip.trigger('click')
    expect(skip.attributes('aria-checked')).toBe('true')
    await wrapper.get('form[aria-label="Novo efeito"]').trigger('submit')
    expect(wrapper.emitted('add-effect')![0]![0]).toMatchObject({ name: 'Atordoado', skipTurn: true })
  })

  test('o efeito que faz perder a vez diz isso nos detalhes e no leitor de tela', async () => {
    const wrapper = mountCombat({ token: { ...token, effects: [{ ...token.effects[0]!, name: 'Atordoado', skipTurn: true, perTurn: -1 }] } })
    expect(wrapper.get('[data-testid="effect-e1"]').attributes('aria-label')).toBe('Atordoado - 2 turnos, perde a vez, 1 de dano por turno')
    await wrapper.get('[data-testid="effect-e1"]').trigger('click')
    expect(wrapper.text()).toContain('Perde a vez')
  })

  test('Vida máx., Centelha máx. e Testes ficam em "Mais opções", fechado', async () => {
    const wrapper = mountCombat()
    await wrapper.get('[data-testid="effect-add"]').trigger('click')
    const more = wrapper.get('[data-testid="effect-more"]')
    expect(more.attributes('open')).toBeUndefined()
    expect(more.text()).toContain('Vida máx.')
    expect(more.text()).toContain('Testes')
  })

  test('efeito sem nome mostra o erro e não envia', async () => {
    const wrapper = mountCombat()
    await wrapper.findAll('button').find((b) => b.text() === 'Efeito')!.trigger('click')
    await wrapper.find('form[aria-label="Novo efeito"]').trigger('submit')
    expect(wrapper.find('[role="alert"]').text()).toBe('Dê um nome ao efeito')
    expect(wrapper.emitted('add-effect')).toBeUndefined()
  })

  test('quem não controla a peça também dá dano, cura e efeitos; só o escudo fica de fora', () => {
    const wrapper = mountCombat({ canControl: false })
    expect(wrapper.find('form[aria-label="Dano ou cura"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="effect-add"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="shield-row"]').exists()).toBe(false)
  })

  test('criatura com a Vida escondida: o jogador ainda acerta; peça morta não', () => {
    expect(mountCombat({ canControl: false, showHp: false, token: { ...token, hp: 0, maxHp: 0 } }).find('form[aria-label="Dano ou cura"]').exists()).toBe(true)
    expect(mountCombat({ token: { ...token, dead: true } }).find('form[aria-label="Dano ou cura"]').exists()).toBe(false)
  })
})

describe('ResourceBar com escudo', () => {
  test('mostra o escudo como trecho cinza e no texto', () => {
    const wrapper = mount(ResourceBar, { props: { label: 'Vida', kind: 'hp', value: 10, max: 10, shield: 10 } })
    expect(wrapper.text()).toContain('+ 10 de escudo')
    expect(wrapper.find('[data-testid="shield-bar"]').attributes('style')).toContain('width: 50%')
  })

  test('sem escudo, nada muda', () => {
    const wrapper = mount(ResourceBar, { props: { label: 'Vida', kind: 'hp', value: 5, max: 10 } })
    expect(wrapper.find('[data-testid="shield-bar"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('escudo')
  })

  test('cada recurso tem a sua cor: Vida vermelho suave, Centelha azul, Brasa âmbar', () => {
    const fill = (kind: 'hp' | 'spark' | 'embers' | 'custom') =>
      mount(ResourceBar, { props: { label: 'X', kind, value: 8, max: 10 } }).get('[data-testid="resource-fill"]').classes()
    expect(fill('hp')).toContain('bg-bar-vitality')
    expect(fill('spark')).toContain('bg-bar-spark')
    expect(fill('embers')).toContain('bg-bar-ember')
    expect(fill('custom')).toContain('bg-accent-bg')
  })

  test('Vida por um fio: barra e número no vermelho forte', () => {
    const wrapper = mount(ResourceBar, { props: { label: 'Vida', kind: 'hp', value: 2, max: 10 } })
    expect(wrapper.get('[data-testid="resource-fill"]').classes()).toContain('bg-danger-bg')
    expect(wrapper.get('[data-testid="resource-value"]').classes()).toContain('text-danger')
    // Centelha baixa não é "perigo": continua azul
    const spark = mount(ResourceBar, { props: { label: 'Centelha', kind: 'spark', value: 1, max: 10 } })
    expect(spark.get('[data-testid="resource-fill"]').classes()).toContain('bg-bar-spark')
    expect(spark.get('[data-testid="resource-value"]').classes()).not.toContain('text-danger')
  })
})
