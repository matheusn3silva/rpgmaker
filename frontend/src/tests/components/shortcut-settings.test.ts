// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ShortcutSettings from '@/components/settings/ShortcutSettings.vue'
import { SHORTCUTS_KEY } from '@/domain/shortcuts'
import { useShortcutsStore } from '@/stores/shortcuts.store'

describe('Configurações → Atalhos', () => {
  beforeEach(() => setActivePinia(createPinia()))
  afterEach(() => localStorage.clear())

  test('começa com os atalhos padrão', () => {
    const wrapper = mount(ShortcutSettings)
    expect(wrapper.get('[data-testid="shortcut-sheet"]').text()).toBe('F')
    expect(wrapper.get('[data-testid="shortcut-chat"]').text()).toBe('C')
  })

  test('toca no atalho, aperta a tecla nova e ela fica salva', async () => {
    const wrapper = mount(ShortcutSettings)
    const button = wrapper.get('[data-testid="shortcut-skills"]')
    await button.trigger('click')
    expect(button.text()).toBe('Aperte a tecla…')
    await button.trigger('keydown', { key: 'g', code: 'KeyG' })
    expect(button.text()).toBe('G')
    expect(JSON.parse(localStorage.getItem(SHORTCUTS_KEY)!).skills).toBe('G')
  })

  test('tecla de outra aba: troca e avisa qual ficou sem atalho', async () => {
    const wrapper = mount(ShortcutSettings)
    const button = wrapper.get('[data-testid="shortcut-skills"]')
    await button.trigger('click')
    await button.trigger('keydown', { key: 'f', code: 'KeyF' })
    expect(useShortcutsStore().shortcuts.sheet).toBeNull()
    expect(wrapper.get('[data-testid="shortcut-sheet"]').text()).toBe('Sem atalho')
    expect(wrapper.get('[data-testid="shortcut-message"]').text()).toContain('Ficha usava essa tecla')
  })

  test('Ctrl não vale; Backspace tira o atalho; "Voltar ao padrão" desfaz tudo', async () => {
    const wrapper = mount(ShortcutSettings)
    const button = wrapper.get('[data-testid="shortcut-chat"]')
    await button.trigger('click')
    await button.trigger('keydown', { key: 'k', code: 'KeyK', ctrlKey: true })
    expect(wrapper.get('[data-testid="shortcut-message"]').text()).toContain('não pode ser atalho')
    await button.trigger('keydown', { key: 'Backspace', code: 'Backspace' })
    expect(button.text()).toBe('Sem atalho')

    await wrapper.get('[data-testid="shortcut-reset"]').trigger('click')
    expect(button.text()).toBe('C')
    expect(localStorage.getItem(SHORTCUTS_KEY)).toBeNull()
  })
})
