import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import {
  clampDockWidth,
  clampSheetHeight,
  defaultDockWidth,
  DESKTOP_QUERY,
  DOCK_WIDTH,
  dockWidthKey,
  layoutStorageKey,
  PANEL_LAYOUT,
  readDockWidth,
  readLayout,
  type DockSide,
} from '@/domain/panel-layout'

/**
 * Painel encaixado da Mesa (gaveta da esquerda ou chat da direita).
 * - Computador: a largura muda pela borda de dentro e fica salva por lado (vale para
 *   todos os painéis daquele lado); sem nada salvo, acompanha a tela.
 * - Celular: gaveta de baixo; a altura muda pela alça de cima e fica salva por painel (`key`).
 */
export function useDockedPanel(key: () => string, side: () => DockSide, el: Ref<HTMLElement | null>) {
  // Sem matchMedia (navegador muito antigo, testes): trata como computador
  const media = typeof window.matchMedia === 'function' ? window.matchMedia(DESKTOP_QUERY) : null
  const desktop = ref(media?.matches ?? true)
  const onMedia = (e: MediaQueryListEvent) => (desktop.value = e.matches)
  const viewportWidth = ref(window.innerWidth)
  const onResize = () => (viewportWidth.value = window.innerWidth)

  const savedWidth = ref(readDockWidth(localStorage.getItem(dockWidthKey(side()))))
  const sheetHeight = ref(readLayout(localStorage.getItem(layoutStorageKey(key()))).sheetHeight)

  const width = computed(() => clampDockWidth(savedWidth.value ?? defaultDockWidth(side(), viewportWidth.value), side(), viewportWidth.value))
  /** A pessoa mudou o tamanho? (mostra o botão de voltar ao padrão) */
  const customized = computed(() => (desktop.value ? savedWidth.value !== null : sheetHeight.value !== null))
  const style = computed(() => {
    const css: Record<string, string> = {}
    // O mínimo do lado deixa a gaveta encolher (flex) sem ficar estreita demais
    if (desktop.value) Object.assign(css, { width: `${width.value}px`, minWidth: `${DOCK_WIDTH[side()].min}px` })
    else if (sheetHeight.value) Object.assign(css, { height: `${sheetHeight.value}px`, maxHeight: 'none' })
    return css
  })

  function save() {
    if (desktop.value) {
      if (savedWidth.value === null) localStorage.removeItem(dockWidthKey(side()))
      else localStorage.setItem(dockWidthKey(side()), String(savedWidth.value))
    } else if (sheetHeight.value === null) localStorage.removeItem(layoutStorageKey(key()))
    else localStorage.setItem(layoutStorageKey(key()), JSON.stringify({ place: null, height: null, sheetHeight: sheetHeight.value }))
  }

  /** Mais largo (`+`) ou mais estreito (`-`), a partir de uma largura. */
  function setWidth(next: number) {
    savedWidth.value = clampDockWidth(next, side(), viewportWidth.value)
  }

  let drag: { id: number; startX: number; startY: number; width: number; height: number } | null = null

  function startResize(event: PointerEvent) {
    const node = el.value
    if (!node || event.button !== 0) return
    event.preventDefault()
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, width: width.value, height: node.getBoundingClientRect().height }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  function onMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    if (desktop.value) {
      // A alça fica na borda de dentro: na gaveta da esquerda, ir para a direita alarga; no chat, ao contrário
      const dx = event.clientX - drag.startX
      setWidth(drag.width + (side() === 'left' ? dx : -dx))
    } else {
      // Gaveta do celular: a alça fica em cima, então subir o dedo aumenta
      sheetHeight.value = clampSheetHeight(drag.height - (event.clientY - drag.startY), window.innerHeight)
    }
  }

  function end() {
    if (!drag) return
    drag = null
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', end)
    window.removeEventListener('pointercancel', end)
    save()
  }

  /** Teclado na alça: setas para os lados (computador) ou para cima e para baixo (celular). */
  function resizeKey(event: KeyboardEvent) {
    const node = el.value
    if (!node) return
    if (desktop.value) {
      const dir = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
      if (!dir) return
      event.preventDefault()
      setWidth(width.value + dir * DOCK_WIDTH.keyStep * (side() === 'left' ? 1 : -1))
    } else {
      const dir = { ArrowUp: 1, ArrowDown: -1 }[event.key]
      if (!dir) return
      event.preventDefault()
      sheetHeight.value = clampSheetHeight(node.getBoundingClientRect().height + dir * PANEL_LAYOUT.keyStep, window.innerHeight)
    }
    save()
  }

  function reset() {
    if (desktop.value) savedWidth.value = null
    else sheetHeight.value = null
    save()
  }

  onMounted(() => {
    media?.addEventListener('change', onMedia)
    window.addEventListener('resize', onResize)
  })
  onBeforeUnmount(() => {
    end()
    media?.removeEventListener('change', onMedia)
    window.removeEventListener('resize', onResize)
  })

  return { desktop, width, style, customized, reset, startResize, resizeKey }
}
