import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import {
  clampHeight,
  clampPlace,
  clampSheetHeight,
  EMPTY_LAYOUT,
  isCustomLayout,
  layoutStorageKey,
  PANEL_LAYOUT,
  readLayout,
  type PanelLayout,
} from '@/domain/panel-layout'

/** A partir daqui é "computador" (igual ao `sm:` do Tailwind): janela solta; abaixo, gaveta. */
const DESKTOP_QUERY = '(min-width: 640px)'

/**
 * Janela da Mesa que a pessoa pode mover (computador) e cuja altura pode mudar
 * (computador e celular). A largura não muda. Lugar e altura ficam no navegador,
 * por janela (`key`), e voltam ao padrão com `reset`.
 */
export function useMovablePanel(key: () => string, el: Ref<HTMLElement | null>) {
  // Sem matchMedia (navegador muito antigo, testes): trata como computador
  const media = typeof window.matchMedia === 'function' ? window.matchMedia(DESKTOP_QUERY) : null
  const desktop = ref(media?.matches ?? true)
  const onMedia = (e: MediaQueryListEvent) => (desktop.value = e.matches)

  const layout = ref<PanelLayout>(readLayout(localStorage.getItem(layoutStorageKey(key()))))
  const customized = computed(() => isCustomLayout(layout.value))

  function save() {
    if (isCustomLayout(layout.value)) localStorage.setItem(layoutStorageKey(key()), JSON.stringify(layout.value))
    else localStorage.removeItem(layoutStorageKey(key()))
  }

  /** Estilo da janela: só o que a pessoa mudou (o resto vem das classes de sempre). */
  const style = computed<Record<string, string>>(() => {
    const { place, height, sheetHeight } = layout.value
    if (!desktop.value) return sheetHeight ? { height: `${sheetHeight}px`, maxHeight: 'none' } : {}
    return {
      // `margin: 0`: a margem que desvia do chat (`sm:ml-…` no TableView) empurraria a janela
      // solta para a direita, e ela nunca passaria para o lado esquerdo do chat
      ...(place && { position: 'fixed', left: `${place.x}px`, top: `${place.y}px`, right: 'auto', bottom: 'auto', margin: '0' }),
      ...(height && { height: `${height}px`, maxHeight: 'none' }),
    }
  })

  const viewport = () => ({ width: window.innerWidth, height: window.innerHeight })

  /** Arrasto em andamento (mover ou mudar a altura). */
  let drag: { kind: 'move' | 'resize'; id: number; startX: number; startY: number; rect: DOMRect } | null = null

  function begin(kind: 'move' | 'resize', event: PointerEvent) {
    const node = el.value
    if (!node || event.button !== 0) return
    if (kind === 'move') {
      // Botões e campos do título continuam funcionando
      if (!desktop.value || (event.target as HTMLElement).closest('button, a, input, select, textarea')) return
    }
    event.preventDefault()
    drag = { kind, id: event.pointerId, startX: event.clientX, startY: event.clientY, rect: node.getBoundingClientRect() }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  function onMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    const { rect } = drag
    if (drag.kind === 'move') {
      layout.value = { ...layout.value, place: clampPlace({ x: rect.left + dx, y: rect.top + dy }, rect, viewport()) }
    } else if (desktop.value) {
      layout.value = { ...layout.value, place: { x: rect.left, y: rect.top }, height: clampHeight(rect.height + dy, rect.top, window.innerHeight) }
    } else {
      // Gaveta: a alça fica em cima, então subir o dedo aumenta
      layout.value = { ...layout.value, sheetHeight: clampSheetHeight(rect.height - dy, window.innerHeight) }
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

  /** Teclado: setas na alça de mover (computador) ou na de altura. */
  function onKey(kind: 'move' | 'resize', event: KeyboardEvent) {
    const node = el.value
    const step = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key]
    if (!node || !step) return
    event.preventDefault()
    const rect = node.getBoundingClientRect()
    const [sx, sy] = step.map((s) => s * PANEL_LAYOUT.keyStep) as [number, number]
    if (kind === 'move') {
      if (!desktop.value) return
      layout.value = { ...layout.value, place: clampPlace({ x: rect.left + sx, y: rect.top + sy }, rect, viewport()) }
    } else if (desktop.value) {
      layout.value = { ...layout.value, place: { x: rect.left, y: rect.top }, height: clampHeight(rect.height + sy, rect.top, window.innerHeight) }
    } else {
      layout.value = { ...layout.value, sheetHeight: clampSheetHeight(rect.height - sy, window.innerHeight) }
    }
    save()
  }

  function reset() {
    layout.value = { ...EMPTY_LAYOUT }
    save()
  }

  /** Tela mudou de tamanho: a janela continua inteira à vista (sem gravar). */
  function refit() {
    const node = el.value
    const { place, height } = layout.value
    if (!node || !desktop.value || !place) return
    const rect = node.getBoundingClientRect()
    const fitted = clampPlace(place, { width: rect.width, height: Math.min(rect.height, window.innerHeight - 2 * PANEL_LAYOUT.margin) }, viewport())
    layout.value = { ...layout.value, place: fitted, height: height && clampHeight(height, fitted.y, window.innerHeight) }
  }

  onMounted(() => {
    media?.addEventListener('change', onMedia)
    window.addEventListener('resize', refit)
    refit()
  })
  onBeforeUnmount(() => {
    end()
    media?.removeEventListener('change', onMedia)
    window.removeEventListener('resize', refit)
  })

  return {
    desktop,
    style,
    customized,
    reset,
    startMove: (event: PointerEvent) => begin('move', event),
    startResize: (event: PointerEvent) => begin('resize', event),
    moveKey: (event: KeyboardEvent) => onKey('move', event),
    resizeKey: (event: KeyboardEvent) => onKey('resize', event),
  }
}
