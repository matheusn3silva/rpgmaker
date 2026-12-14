import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

/**
 * Temas da página. `dark` e `light` são o visual Moderno da Mesa no app todo (decisão do
 * autor em 2026-12-14); `madeira` / `madeira-clara` pintam o app todo de madeira (pedido do
 * autor em 2026-12-06 e mantido por ele); o `roxo` continua como sempre.
 */
export const THEMES = ['dark', 'light', 'roxo', 'madeira', 'madeira-clara'] as const
export type Theme = (typeof THEMES)[number]
const LIGHT_THEMES = ['light', 'madeira-clara'] as const
type LightTheme = (typeof LIGHT_THEMES)[number]
type DarkTheme = Exclude<Theme, LightTheme>

/** Cor da barra do navegador no celular (igual à barra superior de cada tema: lisa no Claro e no Escuro, de madeira nos outros). */
export const BROWSER_BAR_COLORS: Record<Theme, string> = {
  dark: '#0f1621',
  light: '#f7f9fc',
  roxo: '#3d2838',
  madeira: '#2b1f16',
  'madeira-clara': '#7a5a3c',
}

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value)
}

export const isDarkTheme = (t: Theme): t is DarkTheme => !(LIGHT_THEMES as readonly Theme[]).includes(t)

/**
 * Botão ☀/☾: cada escuro tem o seu claro. A madeira escura vai para a clara (e volta);
 * o Escuro e o Roxo vão para o Claro, que volta para o último dos dois.
 */
export function toggledTheme(current: Theme, lastDark: Exclude<DarkTheme, 'madeira'>): Theme {
  if (current === 'madeira') return 'madeira-clara'
  if (current === 'madeira-clara') return 'madeira'
  return isDarkTheme(current) ? 'light' : lastDark
}

export const useThemeStore = defineStore('theme', () => {
    const saved = localStorage.getItem('theme')
    const theme = ref<Theme>(isTheme(saved) ? saved : 'dark')
    const savedDark = localStorage.getItem('theme-dark')
    /** Último escuro (Escuro ou Roxo) escolhido: o Claro volta para ele. */
    const lastDark = ref<'dark' | 'roxo'>(savedDark === 'roxo' ? 'roxo' : 'dark')
    const isDark = computed(() => isDarkTheme(theme.value))
    // A "Madeira da mesa" saiu (2026-12-13): a Mesa tem um visual só, o Moderno (`html.vtt`)
    localStorage.removeItem('hud-style')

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

    watch(theme, applyTheme, { immediate: true })

    return { theme, isDark, setTheme, toggle }
})
