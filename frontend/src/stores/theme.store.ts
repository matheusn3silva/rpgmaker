import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

export const THEMES = ['dark', 'light', 'roxo'] as const
export type Theme = (typeof THEMES)[number]
/** Temas escuros: o ícone ☀/☾ alterna entre o claro e o último escuro usado. */
type DarkTheme = Exclude<Theme, 'light'>

/** Cor da barra do navegador no celular (igual à madeira da barra superior de cada tema). */
export const BROWSER_BAR_COLORS: Record<Theme, string> = { dark: '#3b2c20', light: '#7a5a3c', roxo: '#3d2838' }

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value)
}

export const isDarkTheme = (t: Theme): t is DarkTheme => t !== 'light'

/**
 * Madeira da Mesa (barras e janelas sobre o tabuleiro): escura (padrão), clara
 * (classe `wood-light`) ou o clássico de antes (`hud-classic`). Ver o fim de main.css.
 */
export const HUD_STYLES = ['madeira', 'madeira-clara', 'classico'] as const
export type HudStyle = (typeof HUD_STYLES)[number]

export function isHudStyle(value: unknown): value is HudStyle {
  return typeof value === 'string' && (HUD_STYLES as readonly string[]).includes(value)
}

export const useThemeStore = defineStore('theme', () => {
    const saved = localStorage.getItem('theme')
    const theme = ref<Theme>(isTheme(saved) ? saved : 'dark')
    const savedDark = localStorage.getItem('theme-dark')
    /** Último tema escuro escolhido (volta para ele ao sair do claro). */
    const lastDark = ref<DarkTheme>(isTheme(savedDark) && isDarkTheme(savedDark) ? savedDark : 'dark')
    const isDark = computed(() => isDarkTheme(theme.value))
    const savedHud = localStorage.getItem('hud-style')
    const hudStyle = ref<HudStyle>(isHudStyle(savedHud) ? savedHud : 'madeira')

    function applyTheme(t: Theme) {
        const root = document.documentElement
        // O roxo é um tema escuro: mantém `.dark` (todo `dark:` vale) e troca só as cores
        root.classList.toggle('dark', isDarkTheme(t))
        root.classList.toggle('roxo', t === 'roxo')
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_BAR_COLORS[t])
    }

    function setTheme(t: Theme) {
        theme.value = t
        localStorage.setItem('theme', t)
        if (isDarkTheme(t)) {
            lastDark.value = t
            localStorage.setItem('theme-dark', t)
        }
        applyTheme(t)
    }

    /** Botão ☀/☾: claro ↔ o último escuro (escuro ou roxo). */
    function toggle() {
        setTheme(isDark.value ? 'light' : lastDark.value)
    }

    function setHudStyle(style: HudStyle) {
        hudStyle.value = style
        localStorage.setItem('hud-style', style)
    }

    watch(theme, applyTheme, { immediate: true })
    watch(
        hudStyle,
        (style) => {
            const root = document.documentElement
            root.classList.toggle('hud-classic', style === 'classico')
            root.classList.toggle('wood-light', style === 'madeira-clara')
        },
        { immediate: true },
    )

    return { theme, isDark, setTheme, toggle, hudStyle, setHudStyle }
})
