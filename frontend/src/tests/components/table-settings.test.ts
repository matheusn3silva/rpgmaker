// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import TableSettings from '@/components/settings/TableSettings.vue'
import { DICE3D_STORAGE_KEY } from '@/domain/dice-3d'
import { useDice3DStore } from '@/stores/dice3d.store'

/** Simula o "reduzir movimento" do aparelho. */
function reducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

describe('Configurações → Mesa → Dados 3D', () => {
  beforeEach(() => setActivePinia(createPinia()))
  afterEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  test('começa ligado e desliga com um toque (salvo no aparelho)', async () => {
    reducedMotion(false)
    const wrapper = mount(TableSettings)
    const toggle = wrapper.get('[data-testid="dice3d-switch"]')
    expect(toggle.attributes('role')).toBe('switch')
    expect(toggle.attributes('aria-checked')).toBe('true')
    expect(wrapper.find('[data-testid="dice3d-reduced"]').exists()).toBe(false)

    await toggle.trigger('click')
    expect(toggle.attributes('aria-checked')).toBe('false')
    expect(localStorage.getItem(DICE3D_STORAGE_KEY)).toBe('off')
    expect(useDice3DStore().enabled).toBe(false)
  })

  test('com "reduzir movimento", começa desligado e explica; dá para ligar', async () => {
    reducedMotion(true)
    const wrapper = mount(TableSettings)
    const toggle = wrapper.get('[data-testid="dice3d-switch"]')
    expect(toggle.attributes('aria-checked')).toBe('false')
    expect(wrapper.get('[data-testid="dice3d-reduced"]').text()).toContain('começam desligados')

    await toggle.trigger('click')
    expect(toggle.attributes('aria-checked')).toBe('true')
    expect(localStorage.getItem(DICE3D_STORAGE_KEY)).toBe('on')
  })

  test('a escolha salva vale na próxima vez', () => {
    reducedMotion(true)
    localStorage.setItem(DICE3D_STORAGE_KEY, 'on')
    expect(useDice3DStore().enabled).toBe(true)
  })
})
