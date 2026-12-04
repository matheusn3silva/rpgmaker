import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

type Theme = 'dark' | 'light'

/** Cor da barra do navegador no celular (igual à madeira da barra superior de cada tema). */
export const BROWSER_BAR_COLORS: Record<Theme, string> = { dark: '#3b2c20', light: '#7a5a3c' }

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