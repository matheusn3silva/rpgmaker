import { BOARD_LIMIT } from './board-rules'

/**
 * Cenas e névoa de guerra.
 * A névoa cobre a cena inteira; o Mestre revela (ou esconde de novo) retângulos de casas.
 * Os retângulos são aplicados em ordem: o último vale onde eles se cruzam.
 */
export const SCENE_LIMITS = {
  name: 50,
  perTable: 30,
  /** Retângulos guardados por cena (os cobertos por um maior saem sozinhos). */
  fogRects: 300,
  /** Lado máximo de um retângulo, em casas. */
  fogSide: 1000,
} as const

export interface FogRect {
  x: number
  y: number
  w: number
  h: number
  /** true = revela; false = cobre de novo. */
  reveal: boolean
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** Retângulo com cantos em casas inteiras, largura/altura positivas e dentro dos limites do tabuleiro. */
export function normalizeFogRect(rect: FogRect): FogRect {
  const x0 = Math.floor(Math.min(rect.x, rect.x + rect.w))
  const y0 = Math.floor(Math.min(rect.y, rect.y + rect.h))
  const x1 = Math.ceil(Math.max(rect.x, rect.x + rect.w))
  const y1 = Math.ceil(Math.max(rect.y, rect.y + rect.h))
  const x = clamp(x0, -BOARD_LIMIT, BOARD_LIMIT)
  const y = clamp(y0, -BOARD_LIMIT, BOARD_LIMIT)
  return {
    x,
    y,
    w: clamp(Math.max(1, x1 - x0), 1, SCENE_LIMITS.fogSide),
    h: clamp(Math.max(1, y1 - y0), 1, SCENE_LIMITS.fogSide),
    reveal: rect.reveal,
  }
}

/** `inner` fica inteiro dentro de `outer`? */
export function fogRectCovers(outer: Omit<FogRect, 'reveal'>, inner: Omit<FogRect, 'reveal'>): boolean {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
}

/**
 * Junta um retângulo novo à névoa. Os anteriores que ficam inteiros por baixo dele
 * deixam de importar e saem (assim a lista não cresce à toa). `null` = passou do limite.
 */
export function pushFogRect(rects: FogRect[], rect: FogRect, limit: number = SCENE_LIMITS.fogRects): FogRect[] | null {
  const next = normalizeFogRect(rect)
  const kept = rects.filter((r) => !fogRectCovers(next, r))
  // Cobrir de novo uma área sem nada revelado não muda nada: a névoa já está lá
  if (!next.reveal && !kept.some((r) => r.reveal)) return kept
  if (kept.length >= limit) return null
  return [...kept, next]
}

/** Lê a névoa salva no banco (JSON), descartando o que não for um retângulo válido. */
export function readFog(value: unknown): FogRect[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    const r = item as Partial<FogRect> | null
    if (!r || ![r.x, r.y, r.w, r.h].every((n) => typeof n === 'number' && Number.isFinite(n))) return []
    return [normalizeFogRect({ x: r.x!, y: r.y!, w: r.w!, h: r.h!, reveal: r.reveal !== false })]
  })
}

/** Dá para apagar esta cena? A ativa não (os jogadores estão nela). */
export function sceneDeleteError(sceneId: number, activeSceneId: number | null): string | null {
  return sceneId === activeSceneId ? 'Essa é a cena que os jogadores estão vendo. Ative outra antes de apagar.' : null
}

/** Nome da próxima cena: "Cena 2", "Cena 3"… (o primeiro número que ainda não existe). */
export function nextSceneName(names: string[]): string {
  const taken = new Set(names.map((n) => n.trim().toLowerCase()))
  let n = names.length + 1
  while (taken.has(`cena ${n}`)) n++
  return `Cena ${n}`
}
