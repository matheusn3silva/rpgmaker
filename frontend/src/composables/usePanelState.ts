import { ref, onMounted, onUnmounted } from 'vue'

export type PanelKey = 'players' | 'characters' | 'sheet' | 'chat' | 'draw' | 'background'

export function usePanelState() {
  const isDesktop = ref(false)
  const openPanels = ref<Set<PanelKey>>(new Set())
  let mediaQuery: MediaQueryList | null = null

  function handleMediaChange(e: MediaQueryListEvent) {
    isDesktop.value = e.matches
  }

  function togglePanel(key: PanelKey) {
    const next = new Set(openPanels.value)
    if (next.has(key)) {
      next.delete(key)
    } else {
      if (!isDesktop.value) next.clear()
      next.add(key)
    }
    openPanels.value = next
  }

  function isOpen(key: PanelKey) {
    return openPanels.value.has(key)
  }

  onMounted(() => {
    mediaQuery = window.matchMedia('(min-width: 768px)')
    isDesktop.value = mediaQuery.matches
    mediaQuery.addEventListener('change', handleMediaChange)
  })

  onUnmounted(() => {
    mediaQuery?.removeEventListener('change', handleMediaChange)
  })

  return { isOpen, togglePanel, isDesktop }
}