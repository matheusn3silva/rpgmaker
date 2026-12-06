import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

/**
 * Temas da página. `madeira` / `madeira-clara` pintam o app todo de madeira (pedido do
 * autor em 2026-12-06 e mantido por ele); os outros são os de sempre.
 */
export const THEMES = ['dark', 'light', 'roxo', 'madeira', 'madeira-clara'] as const
export type Theme = (typeof THEMES)[number]
const LIGHT_THEMES = ['light', 'madeira-clara'] as const
type LightTheme = (typeof LIGHT_THEMES)[number]
type DarkTheme = Exclude<Theme, LightTheme>

/** Cor da barra do navegador no celular (igual à madeira da barra superior de cada tema). */
export const BROWSER_BAR_COLORS: Record<Theme, string> = {
  dark: '#3b2c20',
  light: '#7a5a3c',
  roxo: '#3d2838',
  madeira: '#2b1f16',
  'madeira-clara': '#7a5a3c',
}

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value)
}

export const isDarkTheme = (t: Theme): t is DarkTheme => !(LIGHT_THEMES as readonly Theme[]).includes(t)
export const isWoodTheme = (t: Theme) => t === 'madeira' || t === 'madeira-clara'

/**
 * Botão ☀/☾: cada escuro tem o seu claro. A madeira escura vai para a clara (e volta);
 * o Escuro e o Roxo vão para o Claro, que volta para o último dos dois.
 */
export function toggledTheme(current: Theme, lastDark: Exclude<DarkTheme, 'madeira'>): Theme {
  if (current === 'madeira') return 'madeira-clara'
  if (current === 'madeira-clara') return 'madeira'
  return isDarkTheme(current) ? 'light' : lastDark
}

/**
 * Madeira da Mesa (barras e janelas sobre o tabuleiro). `madeira` (padrão) acompanha o
 * tema: clara nos temas claros, escura nos escuros (pedido do autor em 2026-12-06).
 * Também dá para fixar a escura, a clara (classe `wood-light`) ou o clássico de antes
 * (`hud-classic`). Ver o fim de main.css.
 */
export const HUD_STYLES = ['madeira', 'madeira-escura', 'madeira-clara', 'classico'] as const
export type HudStyle = (typeof HUD_STYLES)[number]

export function isHudStyle(value: unknown): value is HudStyle {
  return typeof value === 'string' && (HUD_STYLES as readonly string[]).includes(value)
}

/**
 * A madeira da mesa fica clara? `madeira` segue o tema (claro no claro, escura no escuro),
 * menos nos temas de madeira: lá as janelas ficam ao contrário do fundo, como os cartões
 * (madeira escura → janelas claras; madeira clara → janelas escuras).
 */
export function isLightWood(style: HudStyle, theme: Theme): boolean {
  if (style !== 'madeira') return style === 'madeira-clara'
  if (isWoodTheme(theme)) return theme === 'madeira'
  return !isDarkTheme(theme)
}

export const useThemeStore = defineStore('theme', () => {
    const saved = localStorage.getItem('theme')
    const theme = ref<Theme>(isTheme(saved) ? saved : 'dark')
    const savedDark = localStorage.getItem('theme-dark')
    /** Último escuro (Escuro ou Roxo) escolhido: o Claro volta para ele. */
    const lastDark = ref<'dark' | 'roxo'>(savedDark === 'roxo' ? 'roxo' : 'dark')
    const isDark = computed(() => isDarkTheme(theme.value))
    const savedHud = localStorage.getItem('hud-style')
    const hudStyle = ref<HudStyle>(isHudStyle(savedHud) ? savedHud : 'madeira')

    function applyTheme(t: Theme) {
        const root = document.documentElement
        // O roxo é um tema escuro: mantém `.dark` (todo `dark:` vale) e troca só as cores
        root.classList.toggle('dark', isDarkTheme(t))
        root.classList.toggle('roxo', t === 'roxo')
        // Madeira na página toda: `.madeira` (escura, junto com `.dark`) ou `.madeira-clara`
        root.classList.toggle('madeira', t === 'madeira')
        root.classList.toggle('madeira-clara', t === 'madeira-clara')
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_BAR_COLORS[t])
    }

    function setTheme(t: Theme) {
        theme.value = t
        localStorage.setItem('theme', t)
        if (t === 'dark' || t === 'roxo') {
            lastDark.value = t
            localStorage.setItem('theme-dark', t)
        }
        applyTheme(t)
    }

    /** Botão ☀/☾: troca entre o claro e o escuro do mesmo tipo (ver `toggledTheme`). */
    function toggle() {
        setTheme(toggledTheme(theme.value, lastDark.value))
    }

    function setHudStyle(style: HudStyle) {
        hudStyle.value = style
        localStorage.setItem('hud-style', style)
    }

    watch(theme, applyTheme, { immediate: true })
    watch(
        [hudStyle, theme],
        ([style, t]) => {
            const root = document.documentElement
            root.classList.toggle('hud-classic', style === 'classico')
            root.classList.toggle('wood-light', isLightWood(style, t))
        },
        { immediate: true },
    )

    return { theme, isDark, setTheme, toggle, hudStyle, setHudStyle }
})
