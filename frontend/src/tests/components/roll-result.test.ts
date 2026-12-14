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
    // Só o dado e o resultado: o valor e a tabela do teste não aparecem (pedido do autor)
    expect(wrapper.text()).not.toContain('Luta 12')
    expect(wrapper.text()).not.toContain('Normal 9+')
    // Vantagem ao lado de "Resultado", sem a fórmula; o dado que saiu fica pequeno ao lado
    expect(wrapper.get('[data-testid="roll-mode"]').text()).toBe('Vantagem')
    expect(wrapper.get('[data-testid="roll-label"]').text()).toContain('Resultado')
    expect(wrapper.text()).not.toContain('2d20kh1')
    expect(wrapper.findAll('[data-testid="dropped-die"]')).toHaveLength(1)
  })

  test('sem vantagem nem desvantagem, só "Resultado"', () => {
    const roll: RollResult = { formula: '1d20', terms: [d20([9], [true])], total: 9 }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.find('[data-testid="roll-mode"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="roll-label"]').text()).toBe('Resultado')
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
    expect(wrapper.text()).not.toContain('Força 5')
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

  // Habilidade sem teste (desde 2026-12-10): a rolagem da mensagem é o dano
  const d8plus2 = { formula: '1d8+2', total: 7, terms: [{ kind: 'dice' as const, sign: 1 as const, count: 1, sides: 8, rolls: [5], kept: [true], subtotal: 5 }, { kind: 'flat' as const, sign: 1 as const, value: 2, subtotal: 2 }] }

  test('habilidade (sem teste) mostra a Centelha gasta e o dano, sem nível de sucesso', () => {
    const roll: RollResult = { ...d8plus2, skill: { name: 'Golpe', sparkCost: 3, damageFormula: '1d8+2' } }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.text()).toContain('−3 Centelha')
    expect(wrapper.get('[data-testid="skill-damage"]').text()).toContain('7')
    expect(wrapper.find('[data-testid="test-outcome"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('falhou')
  })

  test('habilidade com alvos: a cura aparece como "Cura" e o efeito que entrou neles', () => {
    const roll: RollResult = {
      ...d8plus2,
      skill: {
        name: 'Bênção',
        sparkCost: 0,
        damageFormula: '1d8+2',
        targetRoll: 'CURA',
        targets: [{ name: 'Iris' }, { name: 'Urso', dead: true }],
        effect: { name: 'Abençoado', kind: 'BUFF', icon: 'blessed' },
      },
    }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.get('[data-testid="skill-damage"]').text()).toContain('Cura')
    expect(wrapper.get('[data-testid="skill-effect"]').text()).toBe('Abençoado nos alvos')
    // Nenhum alvo ganhou o efeito (morto ou sem espaço): a linha não aparece
    const none = mount(RollResultView, { props: { roll: { ...roll, skill: { ...roll.skill!, targets: [{ name: 'Urso', dead: true }, { name: 'Lobo', full: true }] } } } })
    expect(none.find('[data-testid="skill-effect"]').exists()).toBe(false)
  })

  test('habilidade (sem teste) sem dado na descrição: só o gasto, sem dano', () => {
    const roll: RollResult = { formula: '', terms: [], total: 0, skill: { name: 'Expulsão', sparkCost: 2, damageFormula: null } }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.text()).toContain('−2 Centelha')
    expect(wrapper.find('[data-testid="skill-damage"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('0')
  })

  test('habilidade aprimorada (sem teste) mostra a Brasa gasta e o dano', () => {
    const roll: RollResult = { ...d8plus2, skill: { name: 'Golpe', sparkCost: 3, damageFormula: '1d8+2', upgraded: true, emberCost: 2 } }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.get('[data-testid="skill-upgraded"]').text()).toBe('Aprimorada · −2 Brasa')
    expect(wrapper.get('[data-testid="skill-damage"]').text()).toContain('7')
  })

  // Mensagens antigas do chat (com o teste do atributo do arquétipo) continuam aparecendo
  const skillTest = (natural: number, outcome: 'NORMAL' | 'FRACASSO'): RollResult => ({
    formula: '1d20',
    terms: [d20([natural], [true])],
    total: natural,
    test: { kind: 'ATRIBUTO', name: 'Força', value: 10, mode: 'NORMAL', natural, outcome, thresholds: { normal: 11, good: 16, extreme: 19 } },
    skill: { name: 'Golpe', sparkCost: 3, damageFormula: '1d8+2' },
  })

  test('mensagem antiga: habilidade que deu certo mostra a Centelha gasta e o dano', () => {
    const roll: RollResult = {
      ...skillTest(14, 'NORMAL'),
      damage: { formula: '1d8+2', total: 7, terms: [{ kind: 'dice', sign: 1, count: 1, sides: 8, rolls: [5], kept: [true], subtotal: 5 }, { kind: 'flat', sign: 1, value: 2, subtotal: 2 }] },
    }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.text()).toContain('−3 Centelha')
    expect(wrapper.get('[data-testid="skill-damage"]').text()).toContain('7')
  })

  test('mensagem antiga: habilidade que falhou avisa que o dano não foi rolado', () => {
    const wrapper = mount(RollResultView, { props: { roll: { ...skillTest(4, 'FRACASSO'), damage: null } } })
    expect(wrapper.find('[data-testid="skill-damage"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Sem dano: a habilidade falhou (1d8+2 não foi rolado)')
  })

  test('mensagem antiga: habilidade aprimorada mostra a Brasa gasta', () => {
    const roll = { ...skillTest(4, 'FRACASSO'), skill: { name: 'Golpe', sparkCost: 3, damageFormula: '2d8', upgraded: true, emberCost: 2 }, damage: null }
    const wrapper = mount(RollResultView, { props: { roll } })
    expect(wrapper.get('[data-testid="skill-upgraded"]').text()).toBe('Aprimorada · −2 Brasa')
    expect(wrapper.text()).toContain('−3 Centelha')
  })
})

describe('RollResultView — rolagem repetida', () => {
  const line = (roll: number): RollResult => ({
    formula: '1d20+3',
    terms: [d20([roll], [true]), { kind: 'flat', sign: 1, value: 3, subtotal: 3 }],
    total: roll + 3,
  })

  test('3#1d20+3: uma linha numerada por resultado, cada uma com o seu total', () => {
    const roll: RollResult = { ...line(14), formula: '3#1d20+3', repeat: [line(14), line(9), line(20)] }
    const wrapper = mount(RollResultView, { props: { roll } })
    // Sem a fórmula (pedido do autor): só quantas rolagens
    expect(wrapper.text()).toContain('3 rolagens')
    expect(wrapper.text()).not.toContain('3#1d20+3')
    const items = wrapper.get('[data-testid="roll-repeat"]').findAll('li')
    expect(items).toHaveLength(3)
    // text() junta os pedaços sem espaço: número, dados, + 3 e o total
    expect(items.map((li) => li.text().replace(/\s+/g, ''))).toEqual(['1.14+317', '2.9+312', '3.20+32320natural!'])
  })
})

describe('RollResultView — desenho de cada dado (pedido do autor, 2026-12-14)', () => {
  const dice = (sides: number, rolls: number[]): RollResult['terms'][number] => ({
    kind: 'dice',
    sign: 1,
    count: rolls.length,
    sides,
    rolls,
    kept: rolls.map(() => true),
    subtotal: rolls.reduce((a, b) => a + b, 0),
  })

  test.each([4, 6, 8, 10, 12, 20])('d%i: o dado desenhado com as faces e o número', (sides) => {
    const wrapper = mount(RollResultView, { props: { roll: { formula: `1d${sides}`, terms: [dice(sides, [3])], total: 3 } } })
    expect(wrapper.find(`[data-testid="d${sides}-facets"]`).exists()).toBe(true)
    expect(wrapper.get('[data-testid="roll-total"] svg text').text()).toBe('3')
  })

  test.each([22, 100])('d%i (maior que o d20): o desenho do d20, com o número', (sides) => {
    const wrapper = mount(RollResultView, { props: { roll: { formula: `1d${sides}`, terms: [dice(sides, [21])], total: 21 } } })
    expect(wrapper.find('[data-testid="d20-facets"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="roll-total"] svg text').text()).toBe('21')
  })

  test('vários dados (2d100, 3d6): o desenho do dado, sem número, com "×N" no canto', () => {
    const two = mount(RollResultView, { props: { roll: { formula: '2d100', terms: [dice(100, [49, 9])], total: 58 } } })
    const many = two.get('[data-testid="many-dice"]')
    expect(many.find('[data-testid="d20-facets"]').exists()).toBe(true)
    expect(many.find('svg text').exists()).toBe(false)
    expect(many.text()).toBe('×2')
    const three = mount(RollResultView, { props: { roll: { formula: '3d6', terms: [dice(6, [1, 4, 6])], total: 11 } } })
    expect(three.get('[data-testid="many-dice"]').text()).toBe('×3')
    expect(three.find('[data-testid="d6-facets"]').exists()).toBe(true)
  })
})
