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
  pulses: null,
  emberPulses: null,
  size: 1,
  dead: false,
  clone: false,
  shield: 3,
  effects: [{ id: 'e1', name: 'Cego', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: 'DESVANTAGEM' }],
}

function mountCombat(props: Partial<{ token: BoardToken; canControl: boolean; showHp: boolean }> = {}) {
  return mount(TokenCombat, { props: { token, canControl: true, showHp: true, ...props } })
}

describe('TokenCombat', () => {
  test('dano e cura enviam a quantidade digitada', async () => {
    const wrapper = mountCombat()
    await wrapper.find('input[aria-label="Quantos pontos de dano ou cura"]').setValue('4')
    await wrapper.find('form[aria-label="Dano ou cura"]').trigger('submit')
    expect(wrapper.emitted('hit')).toEqual([[{ kind: 'DANO', amount: 4 }]])

    await wrapper.find('input[aria-label="Quantos pontos de dano ou cura"]').setValue('2')
    const cura = wrapper.findAll('button').find((b) => b.text().includes('Cura'))!
    await cura.trigger('click')
    expect(wrapper.emitted('hit')![1]).toEqual([{ kind: 'CURA', amount: 2 }])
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

  test('mostra os efeitos e tira um pelo x', async () => {
    const wrapper = mountCombat()
    expect(wrapper.text()).toContain('Cego')
    expect(wrapper.text()).toContain('Desvantagem nos testes')
    await wrapper.find('button[aria-label="Tirar o efeito Cego"]').trigger('click')
    expect(wrapper.emitted('remove-effect')).toEqual([['e1']])
  })

  test('efeito novo a partir de um modelo pronto', async () => {
    const wrapper = mountCombat()
    await wrapper.findAll('button').find((b) => b.text() === 'Efeito')!.trigger('click')
    await wrapper.find('form[aria-label="Novo efeito"] select').setValue('Fortalecido')
    await wrapper.find('form[aria-label="Novo efeito"]').trigger('submit')
    expect(wrapper.emitted('add-effect')).toEqual([[{ name: 'Fortalecido', kind: 'BUFF', maxHp: 5, maxSpark: 0, test: null }]])
  })

  test('efeito sem nome mostra o erro e não envia', async () => {
    const wrapper = mountCombat()
    await wrapper.findAll('button').find((b) => b.text() === 'Efeito')!.trigger('click')
    await wrapper.find('form[aria-label="Novo efeito"]').trigger('submit')
    expect(wrapper.find('[role="alert"]').text()).toBe('Dê um nome ao efeito')
    expect(wrapper.emitted('add-effect')).toBeUndefined()
  })

  test('quem não controla a peça só vê os efeitos', () => {
    const wrapper = mountCombat({ canControl: false })
    expect(wrapper.text()).toContain('Cego')
    expect(wrapper.find('form[aria-label="Dano ou cura"]').exists()).toBe(false)
    expect(wrapper.find('button[aria-label="Tirar o efeito Cego"]').exists()).toBe(false)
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
})
