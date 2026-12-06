import { beforeEach, describe, expect, test } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { BROWSER_BAR_COLORS, isLightWood, toggledTheme, useThemeStore } from '@/stores/theme.store'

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

  test('madeira da mesa "acompanha o tema": clara nos temas claros, escura nos escuros', async () => {
    const store = useThemeStore()
    const light = () => document.documentElement.classList.contains('wood-light')
    expect(light()).toBe(false)
    store.setTheme('light')
    await nextTick()
    expect(light()).toBe(true)
    store.setHudStyle('madeira-escura')
    await nextTick()
    expect(light()).toBe(false)

    expect(isLightWood('madeira', 'light')).toBe(true)
    expect(isLightWood('madeira', 'roxo')).toBe(false)
    expect(isLightWood('madeira-clara', 'dark')).toBe(true)
    expect(isLightWood('classico', 'light')).toBe(false)
  })

  test('nos temas de madeira, as janelas da mesa ficam ao contrário do fundo', async () => {
    expect(isLightWood('madeira', 'madeira')).toBe(true)
    expect(isLightWood('madeira', 'madeira-clara')).toBe(false)
    // Quem escolheu uma madeira fixa continua com ela
    expect(isLightWood('madeira-escura', 'madeira')).toBe(false)
    expect(isLightWood('madeira-clara', 'madeira-clara')).toBe(true)

    const store = useThemeStore()
    store.setTheme('madeira')
    await nextTick()
    expect(document.documentElement.classList.contains('wood-light')).toBe(true)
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
