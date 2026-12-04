// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import RollResultView from '@/components/table/RollResultView.vue'
import type { RollResult } from '@/types/play.types'

const d20 = (rolls: number[], kept: boolean[]): RollResult['terms'][number] => ({
  kind: 'dice',
  sign: 1,
  count: rolls.length,
  sides: 20,
  rolls,
  kept,
  subtotal: rolls.find((_, i) => kept[i]) ?? 0,
})

describe('RollResultView', () => {
  test('teste de perícia mostra o nível de sucesso e o que precisava tirar', () => {
    const roll: RollResult = {
      formula: '2d20kh1',
      terms: [d20([7, 16], [false, true])],
      total: 16,
      test: {
        kind: 'PERICIA',
        name: 'Luta',
        value: 12,
        mode: 'VANTAGEM',
        natural: 16,
        outcome: 'BOM',
        thresholds: { normal: 9, good: 15, extreme: 19 },
      },
    }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.get('[data-testid="test-outcome"]').text()).toBe('Sucesso Bom')
    expect(wrapper.text()).toContain('Luta 12 · Normal 9+ · Bom 15+ · Extremo 19+')
    expect(wrapper.text()).toContain('Vantagem')
  })

  test('rolagem livre continua destacando o 20 natural', () => {
    const roll: RollResult = { formula: '1d20', terms: [d20([20], [true])], total: 20 }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.find('[data-testid="test-outcome"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('20 natural!')
  })
})
