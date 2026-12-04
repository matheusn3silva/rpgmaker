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

  test('d20 + valor sem 20/1 natural: o Mestre compara com a dificuldade', () => {
    const roll: RollResult = {
      formula: '1d20+5',
      terms: [d20([12], [true]), { kind: 'flat', sign: 1, value: 5, subtotal: 5 }],
      total: 17,
      test: { kind: 'ATRIBUTO', name: 'Força', value: 5, mode: 'NORMAL', rule: 'D20_MAIS_VALOR', natural: 12, outcome: null, thresholds: null },
    }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.get('[data-testid="test-outcome"]').text()).toBe('Compare com a dificuldade')
    expect(wrapper.text()).toContain('Força 5 · O Mestre compara o total com a dificuldade')
  })

  test('2d6 por faixas mostra "Sucesso com custo"', () => {
    const roll: RollResult = {
      formula: '2d6+1',
      terms: [{ kind: 'dice', sign: 1, count: 2, sides: 6, rolls: [3, 4], kept: [true, true], subtotal: 7 }, { kind: 'flat', sign: 1, value: 1, subtotal: 1 }],
      total: 8,
      test: { kind: 'PERICIA', name: 'Fuga', value: 1, mode: 'NORMAL', rule: 'DADOS_2D6', natural: 7, outcome: 'PARCIAL', thresholds: null },
    }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.get('[data-testid="test-outcome"]').text()).toBe('Sucesso com custo')
  })
})
