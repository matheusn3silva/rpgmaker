import { beforeEach, describe, expect, test } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { BROWSER_BAR_COLORS, useThemeStore } from '@/stores/theme.store'

describe('theme store', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.className = ''
    document.head.innerHTML = '<meta name="theme-color" content="">'
    setActivePinia(createPinia())
  })

  const barColor = () => document.querySelector('meta[name="theme-color"]')!.getAttribute('content')

  test('começa no tema escuro quando não há preferência salva', () => {
    const store = useThemeStore()
    expect(store.theme).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(barColor()).toBe(BROWSER_BAR_COLORS.dark)
  })

  test('trocar de tema atualiza a classe, a preferência salva e a cor da barra do celular', () => {
    const store = useThemeStore()
    store.setTheme('light')

    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem('theme')).toBe('light')
    expect(barColor()).toBe(BROWSER_BAR_COLORS.light)
  })

  test('respeita o tema salvo', () => {
    localStorage.setItem('theme', 'light')
    useThemeStore()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
