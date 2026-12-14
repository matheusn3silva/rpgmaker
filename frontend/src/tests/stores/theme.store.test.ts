import { beforeEach, describe, expect, test } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { BROWSER_BAR_COLORS, toggledTheme, useThemeStore } from '@/stores/theme.store'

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

  test('Claro e Escuro (visual Moderno): a barra do celular na cor da barra de cima, sem madeira', () => {
    expect(BROWSER_BAR_COLORS.dark).toBe('#0f1621')
    expect(BROWSER_BAR_COLORS.light).toBe('#f7f9fc')
    // O Roxo e as madeiras continuam com a madeira de sempre
    expect(BROWSER_BAR_COLORS.roxo).toBe('#3d2838')
    expect(BROWSER_BAR_COLORS.madeira).toBe('#2b1f16')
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

  test('a "Madeira da mesa" saiu: a escolha antiga é apagada e não liga mais classes', () => {
    localStorage.setItem('hud-style', 'classico')
    useThemeStore()
    expect(localStorage.getItem('hud-style')).toBeNull()
    expect(document.documentElement.classList.contains('hud-classic')).toBe(false)
    expect(document.documentElement.classList.contains('wood-light')).toBe(false)
  })

  test('tema de madeira na página toda: a escura é um tema escuro e o ☀/☾ troca com a clara', () => {
    const store = useThemeStore()
    const classes = document.documentElement.classList
    store.setTheme('madeira')
    expect(classes.contains('dark')).toBe(true)
    expect(classes.contains('madeira')).toBe(true)
    expect(barColor()).toBe(BROWSER_BAR_COLORS.madeira)

    store.toggle()
    expect(store.theme).toBe('madeira-clara')
    expect(classes.contains('dark')).toBe(false)
    expect(classes.contains('madeira')).toBe(false)
    expect(classes.contains('madeira-clara')).toBe(true)
    store.toggle()
    expect(store.theme).toBe('madeira')

    // O Claro comum continua voltando para o Escuro/Roxo, nunca para a madeira
    expect(toggledTheme('light', 'roxo')).toBe('roxo')
    expect(toggledTheme('dark', 'dark')).toBe('light')
  })
})
