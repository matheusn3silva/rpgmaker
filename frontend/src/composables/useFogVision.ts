import { computed, onScopeDispose, watch } from 'vue'
import type { Point } from '@/domain/board'
import { isPointFogged, visionRadius } from '@/domain/fog'
import {
  EXPLORED_LIMITS,
  mergeExplored,
  newSpans,
  pointVisible,
  polygonSpans,
  visibilityPolygon,
} from '@/domain/vision'
import type { Board, BoardToken } from '@/types/table.types'

/** Espera (ms) antes de mandar ao servidor o que foi visto (vários passos viram um envio). */
const SAVE_DELAY = 1000

interface Options {
  board: () => Board | null | undefined
  isMaster: () => boolean
  canControl: (token: BoardToken) => boolean
  /**
   * Mestre em "Ver como jogador": as peças de onde ele olha (`null` = desligado).
   * Só mostra; nada vai para a penumbra guardada.
   */
  previewIds?: () => number[] | null
  /** Junta o que acabou de ser visto ao tabuleiro na tela. */
  setExplored: (spans: number[]) => void
  /** Guarda no servidor (na cena e versão da névoa em que foi visto). */
  save: (sceneId: number, version: number, spans: number[]) => Promise<unknown>
}

const center = (t: BoardToken): Point => ({ x: t.x + t.size / 2, y: t.y + t.size / 2 })

/**
 * Névoa do lado do jogador: o que as peças dele enxergam agora (cortado pelas
 * paredes), as peças dos outros que estão fora da vista e a penumbra (o que ele
 * já viu, guardado aos poucos no servidor). O Mestre vê tudo: nada disso vale para ele.
 */
export function useFogVision(options: Options) {
  /** Peças de onde se olha: as suas (jogador) ou as escolhidas pelo Mestre na prévia; `null` = sem névoa para você. */
  const viewerIds = computed<Set<number> | null>(() => {
    const board = options.board()
    if (!board?.fog.enabled) return null
    if (!options.isMaster()) return new Set(board.tokens.filter(options.canControl).map((t) => t.id))
    const preview = options.previewIds?.()
    return preview ? new Set(preview) : null
  })

  /** Polígonos (em casas) do que as peças enxergam; `undefined` = névoa desligada ou Mestre (sem prévia). */
  const visionAreas = computed<Point[][] | undefined>(() => {
    const board = options.board()
    const viewers = viewerIds.value
    if (!board || !viewers) return undefined
    return board.tokens
      .filter((t) => viewers.has(t.id))
      .map((t) => visibilityPolygon(center(t), visionRadius(t), board.walls))
  })

  /** Peças dos outros fora da vista (na névoa ou só na penumbra): não aparecem. */
  const hiddenTokenIds = computed<number[]>(() => {
    const board = options.board()
    const areas = visionAreas.value
    const viewers = viewerIds.value
    if (!board || !areas || !viewers) return []
    return board.tokens
      .filter(
        (t) =>
          !viewers.has(t.id) &&
          !pointVisible(center(t), areas, isPointFogged(center(t), board.fog.rects)),
      )
      .map((t) => t.id)
  })

  let pending: { sceneId: number; version: number; spans: number[] } | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  function flush() {
    timer = undefined
    const batch = pending
    pending = null
    if (!batch) return
    for (let i = 0; i < batch.spans.length; i += EXPLORED_LIMITS.spansPerRequest * 3) {
      // Falhou (ex.: queda de rede): fica só na tela; a próxima vista manda de novo o que faltar
      options
        .save(
          batch.sceneId,
          batch.version,
          batch.spans.slice(i, i + EXPLORED_LIMITS.spansPerRequest * 3),
        )
        .catch(() => undefined)
    }
  }

  // O que as peças enxergam agora entra na penumbra (só o que ainda não estava)
  watch(
    visionAreas,
    (areas) => {
      const board = options.board()
      // A prévia do Mestre não vira penumbra (é só para ele testar)
      if (!board || !areas?.length || options.isMaster()) return
      const seen = areas.reduce<number[]>((all, area) => mergeExplored(all, polygonSpans(area)), [])
      const fresh = newSpans(board.explored, seen)
      if (!fresh.length) return
      options.setExplored(mergeExplored(board.explored, fresh))
      const { sceneId } = board
      const { version } = board.fog
      if (pending && (pending.sceneId !== sceneId || pending.version !== version)) pending = null
      pending = { sceneId, version, spans: pending ? mergeExplored(pending.spans, fresh) : fresh }
      clearTimeout(timer)
      timer = setTimeout(flush, SAVE_DELAY)
    },
    { immediate: true },
  )

  onScopeDispose(() => {
    clearTimeout(timer)
    flush()
  })

  return { visionAreas, hiddenTokenIds }
}
