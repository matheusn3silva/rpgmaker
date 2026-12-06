// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import FloatingPanel from '@/components/table/FloatingPanel.vue'
import { layoutStorageKey } from '@/domain/panel-layout'

const KEY = layoutStorageKey('Habilidades')

describe('FloatingPanel — mover e mudar a altura', () => {
  afterEach(() => localStorage.clear())

  test('abre no lugar e na altura salvos', () => {
    localStorage.setItem(KEY, JSON.stringify({ place: { x: 40, y: 60 }, height: 300, sheetHeight: null }))
    const wrapper = mount(FloatingPanel, { props: { title: 'Habilidades' } })
    const style = wrapper.get('section').attributes('style')
    expect(style).toContain('position: fixed')
    expect(style).toContain('left: 40px')
    expect(style).toContain('top: 60px')
    expect(style).toContain('height: 300px')
  })

  test('sem nada salvo: lugar de sempre e sem botão de voltar', () => {
    const wrapper = mount(FloatingPanel, { props: { title: 'Habilidades' } })
    expect(wrapper.get('section').attributes('style') ?? '').not.toContain('position')
    expect(wrapper.find('[data-testid="panel-reset"]').exists()).toBe(false)
  })

  test('setas na alça mudam a altura (a largura não), salvam e "voltar" desfaz', async () => {
    const wrapper = mount(FloatingPanel, { props: { title: 'Habilidades' } })
    await wrapper.get('[data-testid="panel-resize-bottom"]').trigger('keydown', { key: 'ArrowDown' })
    const style = wrapper.get('section').attributes('style')!
    expect(style).toMatch(/height: \d+px/)
    expect(style).not.toContain('width')
    expect(localStorage.getItem(KEY)).not.toBeNull()

    await wrapper.get('[data-testid="panel-reset"]').trigger('click')
    expect(wrapper.get('section').attributes('style') ?? '').not.toContain('height')
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  test('cada painel guarda o seu (pelo título ou por layoutKey)', () => {
    localStorage.setItem(KEY, JSON.stringify({ place: { x: 40, y: 60 }, height: null, sheetHeight: null }))
    const other = mount(FloatingPanel, { props: { title: 'Ficha' } })
    expect(other.get('section').attributes('style') ?? '').not.toContain('left')
  })
})
