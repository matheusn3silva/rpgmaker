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
    expect(wrapper.get('button').classes()).toContain('z-35')
  })
})
