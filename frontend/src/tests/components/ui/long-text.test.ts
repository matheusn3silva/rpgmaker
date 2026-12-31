import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import LongText from '@/components/ui/LongText.vue'

describe('LongText', () => {
  test('a rolagem fica na caixa do texto, que também recebe o foco do teclado', () => {
    const wrapper = mount(LongText, { props: { html: '<p>Nasci em Lensy.</p>', label: 'História' } })

    const box = wrapper.get('[role="region"]')
    expect(box.attributes('aria-label')).toBe('História')
    expect(box.attributes('tabindex')).toBe('0')
    expect(box.classes()).toContain('overflow-y-auto')
    expect(box.html()).toContain('<p>Nasci em Lensy.</p>')
  })

  test('"Voltar ao início" só aparece depois de rolar, e leva ao começo', async () => {
    const wrapper = mount(LongText, { props: { html: '<p>Texto</p>', label: 'História' }, attachTo: document.body })
    const box = wrapper.get('[role="region"]')
    expect(wrapper.find('button').exists()).toBe(false)

    box.element.scrollTop = 5000
    await box.trigger('scroll')
    await wrapper.get('button').trigger('click')

    expect(box.element.scrollTop).toBe(0)
    expect(wrapper.find('button').exists()).toBe(false)
    expect(document.activeElement).toBe(box.element)
    wrapper.unmount()
  })
})
