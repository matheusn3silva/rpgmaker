import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import OfficialRulebook from '@/components/system/OfficialRulebook.vue'

// Regras dos PDFs oficiais de 2026-12-10 (Ashen, Shard, Lumen e Perícias)
describe('OfficialRulebook', () => {
  const wrapper = mount(OfficialRulebook)

  test('descreve o POD', () => {
    expect(wrapper.get('[data-testid="power-description"]').text()).toContain('POD 0 é incapaz de utilizar Centelha')
  })

  test('a Brasa é calculada (POD ÷ 2) e o Ashen usa CON', () => {
    expect(wrapper.text()).toContain('POD ÷ 2')
    expect(wrapper.text()).toContain('Centelha = (CON + POD) ÷ 2')
  })

  test('habilidades não falham e o gasto mínimo de Centelha fica no texto', () => {
    const rules = wrapper.get('[data-testid="spark-rules"]').text()
    expect(rules).toContain('Habilidades não têm chance de erro')
    expect(rules).toContain('o gasto mínimo de Centelha por uso de habilidade é 1')
    expect(wrapper.text()).toContain('sem teste')
  })

  test('a tabela de FOR + TAM mostra só o Dano Extra (sem o Corpo)', () => {
    expect(wrapper.text()).toContain('Dano Extra')
    expect(wrapper.text()).not.toContain('Corpo')
  })
})
