import { BOARD_LIMIT } from './board-rules'

/**
 * Cenas e névoa de guerra.
 * A névoa cobre a cena inteira; o Mestre revela (ou esconde de novo) retângulos de casas
 * ou passa um pincel redondo. As formas são aplicadas em ordem: a última vale onde elas se cruzam.
 */
export const SCENE_LIMITS = {
  name: 50,
  perTable: 30,
  /** Retângulos guardados por cena (os cobertos por um maior saem sozinhos). */
  fogRects: 300,
  /** Lado máximo de um retângulo, em casas. */
  fogSide: 1000,
  /** Pontos de uma pincelada (o cliente já pula os muito próximos). */
  brushPoints: 400,
  /** Pontos de pincel somados na cena inteira (o JSON não cresce sem fim). */
  brushTotal: 20_000,
  /** Raio do pincel, em casas. */
  brushRadius: { min: 0.5, max: 10 },
} as const

export interface FogRect {
  x: number
  y: number
  w: number
  h: number
  /** true = revela; false = cobre de novo. */
  reveal: boolean
}

/**
 * Pincelada redonda: um traço grosso com pontas redondas (um ponto só = um círculo).
 * `points` = [x0, y0, x1, y1, …] em casas (podem ser fracionadas); `r` = raio do pincel.
 */
export interface FogBrush {
  shape: 'brush'
  points: number[]
  r: number
  reveal: boolean
}

export type FogShape = FogRect | FogBrush

export function isBrush(shape: FogShape): shape is FogBrush {
  return (shape as FogBrush).shape === 'brush'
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

/** Pincelada com os pontos dentro do tabuleiro, arredondados a 1/100 de casa e sem repetidos seguidos. `null` = sem pontos. */
export function normalizeFogBrush(brush: Omit<FogBrush, 'shape'>): FogBrush | null {
  const { min, max } = SCENE_LIMITS.brushRadius
  const r = Math.round(clamp(Number.isFinite(brush.r) ? brush.r : min, min, max) * 100) / 100
  const points: number[] = []
  const raw = Array.isArray(brush.points) ? brush.points : []
  for (let i = 0; i + 1 < raw.length && points.length < SCENE_LIMITS.brushPoints * 2; i += 2) {
    const [x, y] = [raw[i], raw[i + 1]]
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) continue
    const px = Math.round(clamp(x, -BOARD_LIMIT, BOARD_LIMIT) * 100) / 100
    const py = Math.round(clamp(y, -BOARD_LIMIT, BOARD_LIMIT) * 100) / 100
    if (points.length && points[points.length - 2] === px && points[points.length - 1] === py) continue
    points.push(px, py)
  }
  return points.length ? { shape: 'brush', points, r, reveal: brush.reveal } : null
}

/** Caixa (em casas) que contém a forma inteira. */
export function fogBounds(shape: FogShape): Omit<FogRect, 'reveal'> {
  if (!isBrush(shape)) return { x: shape.x, y: shape.y, w: shape.w, h: shape.h }
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (let i = 0; i < shape.points.length; i += 2) {
    x0 = Math.min(x0, shape.points[i]!)
    x1 = Math.max(x1, shape.points[i]!)
    y0 = Math.min(y0, shape.points[i + 1]!)
    y1 = Math.max(y1, shape.points[i + 1]!)
  }
  return { x: x0 - shape.r, y: y0 - shape.r, w: x1 - x0 + 2 * shape.r, h: y1 - y0 + 2 * shape.r }
}

/** Pontos de pincel guardados na cena. */
export function brushPointCount(shapes: FogShape[]): number {
  return shapes.reduce((sum, s) => sum + (isBrush(s) ? s.points.length / 2 : 0), 0)
}

/** `inner` fica inteiro dentro de `outer`? */
export function fogRectCovers(outer: Omit<FogRect, 'reveal'>, inner: Omit<FogRect, 'reveal'>): boolean {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h
}

/**
 * Junta uma forma nova à névoa. As anteriores que ficam inteiras por baixo de um retângulo
 * novo deixam de importar e saem (assim a lista não cresce à toa). `null` = passou do limite.
 */
export function pushFogShape(shapes: FogShape[], shape: FogShape, limit: number = SCENE_LIMITS.fogRects): FogShape[] | null {
  const next = isBrush(shape) ? normalizeFogBrush(shape) : normalizeFogRect(shape)
  if (!next) return shapes
  const kept = isBrush(next) ? shapes : shapes.filter((s) => !fogRectCovers(next, fogBounds(s)))
  // Cobrir de novo uma área sem nada revelado não muda nada: a névoa já está lá
  if (!next.reveal && !kept.some((s) => s.reveal)) return kept
  if (kept.length >= limit) return null
  if (isBrush(next) && brushPointCount(kept) + next.points.length / 2 > SCENE_LIMITS.brushTotal) return null
  return [...kept, next]
}

/** Lê a névoa salva no banco (JSON), descartando o que não for um retângulo ou uma pincelada válida. */
export function readFog(value: unknown): FogShape[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item): FogShape[] => {
    if (!item || typeof item !== 'object') return []
    const reveal = (item as { reveal?: unknown }).reveal !== false
    if ((item as FogBrush).shape === 'brush') {
      const b = item as Partial<FogBrush>
      const brush = normalizeFogBrush({ points: Array.isArray(b.points) ? b.points : [], r: typeof b.r === 'number' ? b.r : NaN, reveal })
      return brush ? [brush] : []
    }
    const r = item as Partial<FogRect>
    if (![r.x, r.y, r.w, r.h].every((n) => typeof n === 'number' && Number.isFinite(n))) return []
    return [normalizeFogRect({ x: r.x!, y: r.y!, w: r.w!, h: r.h!, reveal })]
  })
}

/**
 * Dá para apagar esta cena? A principal não (os jogadores novos entram nela e quem
 * estava na cena apagada volta para ela).
 */
export function sceneDeleteError(sceneId: number, mainSceneId: number | null): string | null {
  return sceneId === mainSceneId ? 'Essa é a cena principal. Mostre outra a todos antes de apagar.' : null
}

// ── Quem vê cada cena ──────────────────────────────────────
// Cada jogador está numa cena só: a dele (escolhida pelo Mestre) ou, sem escolha, a
// principal. O Mestre vê todas. Os avisos do tabuleiro vão só para quem vê a cena.

/** Jogador com a cena em que está (`null` = a principal). */
export interface PlayerPlace {
  userId: number
  sceneId: number | null
}

/**
 * Quem recebe os avisos de uma cena, além do Mestre: `'all'` (todos os jogadores estão
 * nela: um aviso só para a sala) ou a lista dos jogadores que estão nela (pode ser vazia).
 */
export type SceneAudience = 'all' | { players: number[] }

/** Cena que o jogador vê. */
export const placeOf = (player: { sceneId: number | null }, mainSceneId: number) => player.sceneId ?? mainSceneId

/** Jogadores que estão nesta cena. */
export function playersIn(players: readonly PlayerPlace[], mainSceneId: number, sceneId: number): number[] {
  return players.filter((p) => placeOf(p, mainSceneId) === sceneId).map((p) => p.userId)
}

export function sceneAudience(players: readonly PlayerPlace[], mainSceneId: number, sceneId: number): SceneAudience {
  const here = playersIn(players, mainSceneId, sceneId)
  return here.length === players.length ? 'all' : { players: here }
}

/** Esta pessoa recebe os avisos da cena? */
export function audienceIncludes(audience: SceneAudience, viewer: { userId: number; isMaster: boolean }): boolean {
  return viewer.isMaster || audience === 'all' || audience.players.includes(viewer.userId)
}

/** Algum jogador vê a cena? (Sem nenhum, ela está só "em preparo" para o Mestre.) */
export function audienceHasPlayers(audience: SceneAudience, playerCount: number): boolean {
  return audience === 'all' ? playerCount > 0 : audience.players.length > 0
}

/** Valor a gravar em `TableMember.sceneId` (a principal fica `null`: segue a principal). */
export const storedPlace = (sceneId: number, mainSceneId: number) => (sceneId === mainSceneId ? null : sceneId)

/** Nome da próxima cena: "Cena 2", "Cena 3"… (o primeiro número que ainda não existe). */
export function nextSceneName(names: string[]): string {
  const taken = new Set(names.map((n) => n.trim().toLowerCase()))
  let n = names.length + 1
  while (taken.has(`cena ${n}`)) n++
  return `Cena ${n}`
}
