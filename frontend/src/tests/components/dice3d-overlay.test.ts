// @vitest-environment jsdom
import { describe, expect, test, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import Dice3DOverlay from '@/components/table/Dice3DOverlay.vue'

describe('Dice3DOverlay', () => {
  test('não recebe toques (o cartão do resultado, por cima, é que fecha)', () => {
    const wrapper = mount(Dice3DOverlay, { props: { roll: null } })
    const canvas = wrapper.get('[data-testid="dice3d-canvas"]')
    expect(canvas.classes()).toEqual(expect.arrayContaining(['pointer-events-none', 'absolute', 'inset-0']))
    expect(canvas.attributes('aria-hidden')).toBe('true')
  })

  test('sem WebGL no aparelho, avisa para a Mesa voltar aos dados desenhados', async () => {
    // O jsdom não tem WebGL: o three.js não consegue criar a tela
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const wrapper = mount(Dice3DOverlay, { props: { roll: null } })
    await wrapper.setProps({ roll: { key: 1, dice: [{ kind: 'd20', face: 13, dropped: false }] } })
    await vi.waitFor(async () => {
      await flushPromises()
      expect(wrapper.emitted('failed')).toHaveLength(1)
    })
    vi.restoreAllMocks()
  })
})
