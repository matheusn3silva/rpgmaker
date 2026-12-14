// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import DiceRollOverlay, { type DiceShow } from '@/components/table/DiceRollOverlay.vue'

const d20 = (value: number) => ({ sides: 20, value, kept: true })

const base: DiceShow = {
  key: 1,
  title: 'Iris',
  label: '3#1d20+3',
  faces: [d20(14), d20(9), d20(8)],
  total: 17,
  outcome: null,
  damage: null,
  rolling: false,
}

describe('DiceRollOverlay', () => {
  test('rolagem repetida: uma linha por repetição, cada uma com o seu total', () => {
    const show: DiceShow = {
      ...base,
      lines: [
        { faces: [d20(14)], total: 17 },
        { faces: [d20(9)], total: 12 },
        { faces: [d20(8)], total: 11 },
      ],
    }
    const wrapper = mount(DiceRollOverlay, { props: { show } })
    const items = wrapper.get('[data-testid="dice-lines"]').findAll('li')
    expect(items.map((li) => li.text().replace(/\s+/g, ''))).toEqual(['1.1417', '2.912', '3.811'])
    // Sem o "Total" único (cada linha tem o seu)
    expect(wrapper.text()).not.toContain('Total')
    expect(wrapper.get('button').attributes('aria-label')).toBe('Iris: 3#1d20+3, totais 17, 12, 11. Toque para fechar')
  })

  test('muitas repetições: mostra as primeiras e avisa quantas ficaram no chat', () => {
    const lines = Array.from({ length: 8 }, (_, i) => ({ faces: [d20(i + 1)], total: i + 4 }))
    const wrapper = mount(DiceRollOverlay, { props: { show: { ...base, lines } } })
    expect(wrapper.get('[data-testid="dice-lines"]').text()).toContain('+2 no chat')
  })

  test('rolagem comum continua com um total só', () => {
    const wrapper = mount(DiceRollOverlay, { props: { show: { ...base, label: '1d20', faces: [d20(14)], total: 14 } } })
    expect(wrapper.find('[data-testid="dice-lines"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Total')
    expect(wrapper.text()).toContain('14')
  })

  test('fica acima dos painéis abertos (as gavetas do celular usam z-30)', () => {
    const wrapper = mount(DiceRollOverlay, { props: { show: base } })
    expect(wrapper.get('[data-testid="dice-overlay"]').classes()).toContain('z-35')
  })
})

describe('DiceRollOverlay com "reduzir movimento"', () => {
  const single: DiceShow = { ...base, label: '1d20', faces: [d20(14)], total: 14 }
  const dieClasses = (wrapper: ReturnType<typeof mount>) => wrapper.get('span.inline-block').classes()

  test('sem pedido do aparelho: sem aviso, animação só com motion-safe', () => {
    const wrapper = mount(DiceRollOverlay, { props: { show: { ...single, rolling: true } } })
    expect(wrapper.find('[data-testid="dice-still"]').exists()).toBe(false)
    expect(dieClasses(wrapper)).toContain('motion-safe:animate-dice-roll')
  })

  test('dados parados pelo aparelho: aviso e botão Ver animação, que avisa a mesa', async () => {
    const wrapper = mount(DiceRollOverlay, { props: { show: single, still: true } })
    const notice = wrapper.get('[data-testid="dice-still"]')
    expect(notice.text()).toContain('Animação reduzida pelo seu aparelho')

    await notice.get('button').trigger('click')

    expect(wrapper.emitted('motion')).toHaveLength(1)
    // O toque no botão não fecha os dados
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  test('com Ver animação, os dados rolam mesmo com "reduzir movimento"', () => {
    const rolling = mount(DiceRollOverlay, { props: { show: { ...single, rolling: true }, motion: true } })
    expect(dieClasses(rolling)).toContain('animate-dice-roll')
    expect(dieClasses(rolling)).not.toContain('motion-safe:animate-dice-roll')

    const landed = mount(DiceRollOverlay, { props: { show: single, motion: true } })
    expect(dieClasses(landed)).toContain('animate-dice-land')
  })

  test('o cartão continua fechando ao toque', async () => {
    const wrapper = mount(DiceRollOverlay, { props: { show: single, still: true } })
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})

describe('DiceRollOverlay com os Dados 3D', () => {
  const single: DiceShow = { ...base, label: '1d20', faces: [d20(14)], total: 14 }

  test('enquanto os dados 3D rolam, o cartão espera', () => {
    const wrapper = mount(DiceRollOverlay, { props: { show: { ...single, rolling: true, dice3d: 'all' } } })
    expect(wrapper.find('[data-testid="dice-overlay"]').exists()).toBe(false)
  })

  test('parados: o cartão vem embaixo, com o total e sem repetir os dados', () => {
    const wrapper = mount(DiceRollOverlay, { props: { show: { ...single, dice3d: 'all' } } })
    const overlay = wrapper.get('[data-testid="dice-overlay"]')
    expect(overlay.classes()).toContain('top-[74%]')
    expect(wrapper.find('[data-testid="dice-faces"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="dice-total"]').text()).toContain('14')
  })

  test('com dados que não aparecem em 3D (d3, dados demais), o cartão mostra todos', () => {
    const wrapper = mount(DiceRollOverlay, { props: { show: { ...single, faces: [d20(14), { sides: 3, value: 2, kept: true }], dice3d: 'some' } } })
    expect(wrapper.get('[data-testid="dice-faces"]').findAll('svg')).toHaveLength(2)
  })

  test('sem os Dados 3D, o cartão fica no meio como antes', () => {
    const wrapper = mount(DiceRollOverlay, { props: { show: single } })
    expect(wrapper.get('[data-testid="dice-overlay"]').classes()).toContain('top-[40%]')
    expect(wrapper.find('[data-testid="dice-faces"]').exists()).toBe(true)
  })
})
