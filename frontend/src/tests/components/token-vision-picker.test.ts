// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import TokenVisionPicker from '@/components/table/TokenVisionPicker.vue'
import { VISION_MARKS } from '@/domain/fog'

const mountPicker = (vision: number | null = 6) => mount(TokenVisionPicker, { props: { vision, name: 'Lobo' } })

describe('TokenVisionPicker — a barra da Visão em cima das ferramentas', () => {
  test('marcas a cada 12 casas (---°---°---°---°---), pintadas até o raio atual', () => {
    expect(VISION_MARKS).toEqual([12, 24, 36, 48])
    const marks = mountPicker(30).findAll('[data-testid="token-vision-mark"]')
    expect(marks).toHaveLength(4)
    expect(marks.map((m) => m.classes().includes('bg-accent-bg'))).toEqual([true, true, false, false])
    expect(marks[0]!.attributes('style')).toContain('left: 20%')
  })

  test('o Mestre arrasta (0 a 60): o mapa mostra a prévia e, ao soltar, a visão é salva', async () => {
    const wrapper = mountPicker(6)
    const slider = wrapper.get<HTMLInputElement>('[data-testid="token-vision-slider"]')
    expect(wrapper.get('[data-testid="token-vision-label"]').text()).toBe('6 casas (9 m)')
    expect(slider.attributes('max')).toBe('60')
    expect(slider.attributes('aria-label')).toBe('Visão de Lobo')
    expect(slider.element.value).toBe('6')

    slider.element.value = '12'
    await slider.trigger('input')
    // Enquanto arrasta: o texto acompanha e o mapa mostra o círculo, sem salvar
    expect(wrapper.get('[data-testid="token-vision-label"]').text()).toBe('12 casas (18 m)')
    expect(wrapper.emitted('preview')).toEqual([[12]])
    expect(wrapper.emitted('change')).toBeUndefined()

    await slider.trigger('change')
    expect(wrapper.emitted('change')).toEqual([[12]])
    expect(wrapper.emitted('preview-end')).toHaveLength(1)
  })

  test('no começo da barra (0): só a peça', async () => {
    const wrapper = mountPicker(6)
    const slider = wrapper.get<HTMLInputElement>('[data-testid="token-vision-slider"]')
    slider.element.value = '0'
    await slider.trigger('input')
    await slider.trigger('change')
    expect(wrapper.emitted('change')).toEqual([[null]])
  })

  test('soltar no mesmo valor não salva nada', async () => {
    const wrapper = mountPicker(6)
    await wrapper.get('[data-testid="token-vision-slider"]').trigger('change')
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(wrapper.emitted('preview-end')).toHaveLength(1)
  })

  test('a visão salva chega: a barra mostra o valor novo', async () => {
    const wrapper = mountPicker(6)
    const slider = wrapper.get<HTMLInputElement>('[data-testid="token-vision-slider"]')
    slider.element.value = '20'
    await slider.trigger('input')
    await wrapper.setProps({ vision: 8 })
    expect(wrapper.get('[data-testid="token-vision-label"]').text()).toBe('8 casas (12 m)')
  })

  test('sem visão própria: "Só a peça", com a barra no começo', () => {
    const wrapper = mountPicker(null)
    expect(wrapper.get('[data-testid="token-vision-label"]').text()).toBe('Só a peça')
    expect(wrapper.get<HTMLInputElement>('[data-testid="token-vision-slider"]').element.value).toBe('0')
  })
})
