import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

type Theme = 'dark' | 'light'

/** Cor da barra do navegador no celular (igual ao fundo da página de cada tema). */
export const BROWSER_BAR_COLORS: Record<Theme, string> = { dark: '#16120e', light: '#f3ebdc' }

export const useThemeStore = defineStore('theme', () => {
    const saved = localStorage.getItem('theme') as Theme | null
    const theme = ref<Theme>(saved ?? 'dark')

    function applyTheme(t: Theme) {
        document.documentElement.classList.toggle('dark', t === 'dark')
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_BAR_COLORS[t])
    }

    function setTheme(t: Theme) {
        theme.value = t
        localStorage.setItem('theme', t)
        applyTheme(t)
    }

    watch(theme, applyTheme, { immediate: true })

    return { theme, setTheme }
})