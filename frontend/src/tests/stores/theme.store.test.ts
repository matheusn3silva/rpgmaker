import { beforeEach, describe, expect, test } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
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

  test('roxo é um tema escuro: mantém .dark e acrescenta .roxo', () => {
    const store = useThemeStore()
    store.setTheme('roxo')

    const classes = document.documentElement.classList
    expect(classes.contains('dark')).toBe(true)
    expect(classes.contains('roxo')).toBe(true)
    expect(store.isDark).toBe(true)
    expect(barColor()).toBe(BROWSER_BAR_COLORS.roxo)

    store.setTheme('dark')
    expect(classes.contains('roxo')).toBe(false)
  })

  test('o ícone ☀/☾ alterna entre o claro e o último escuro usado', () => {
    const store = useThemeStore()
    store.setTheme('roxo')
    store.toggle()
    expect(store.theme).toBe('light')
    store.toggle()
    expect(store.theme).toBe('roxo')
  })

  test('lembra o último escuro entre visitas e ignora valor salvo inválido', () => {
    localStorage.setItem('theme', 'light')
    localStorage.setItem('theme-dark', 'roxo')
    useThemeStore().toggle()
    expect(document.documentElement.classList.contains('roxo')).toBe(true)

    setActivePinia(createPinia())
    localStorage.setItem('theme', 'neon')
    expect(useThemeStore().theme).toBe('dark')
  })

  test('respeita o tema salvo', () => {
    localStorage.setItem('theme', 'light')
    useThemeStore()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  test('madeira da mesa: escura por padrão; clara liga .wood-light; o clássico fica salvo e liga .hud-classic', async () => {
    const store = useThemeStore()
    expect(store.hudStyle).toBe('madeira')
    expect(document.documentElement.classList.contains('hud-classic')).toBe(false)

    store.setHudStyle('classico')
    await nextTick()
    expect(document.documentElement.classList.contains('hud-classic')).toBe(true)
    expect(localStorage.getItem('hud-style')).toBe('classico')

    // Madeira clara: liga .wood-light e desliga o clássico
    store.setHudStyle('madeira-clara')
    await nextTick()
    expect(document.documentElement.classList.contains('wood-light')).toBe(true)
    expect(document.documentElement.classList.contains('hud-classic')).toBe(false)

    setActivePinia(createPinia())
    localStorage.setItem('hud-style', 'neon')
    expect(useThemeStore().hudStyle).toBe('madeira')
  })
})
