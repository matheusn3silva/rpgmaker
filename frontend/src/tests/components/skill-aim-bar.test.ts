import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import SkillAimBar from '@/components/table/SkillAimBar.vue'

describe('SkillAimBar (modo de mirar)', () => {
  test('mostra a habilidade, quantas peças e o que ela faz; "Usar" só com alvos', async () => {
    const wrapper = mount(SkillAimBar, { props: { skillName: 'Onda de choque', count: 0, summary: 'Dano nos alvos' } })
    expect(wrapper.text()).toContain('Onda de choque: toque nas peças afetadas.')
    expect(wrapper.get('[data-testid="aim-count"]').text()).toBe('Nenhuma peça escolhida · Dano nos alvos')
    expect(wrapper.get('[data-testid="aim-confirm"]').attributes('disabled')).toBeDefined()
    await wrapper.setProps({ count: 2 })
    expect(wrapper.get('[data-testid="aim-confirm"]').text()).toBe('Usar em 2')
    await wrapper.get('[data-testid="aim-confirm"]').trigger('click')
    await wrapper.get('[data-testid="aim-cancel"]').trigger('click')
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.emitted('cancel')).toHaveLength(1)
  })
})
