/**
 * Mapa de fundo do tabuleiro (regras puras, sem Vue).
 * Posição = canto superior esquerdo, em casas; largura em casas; a altura
 * segue a proporção da imagem (`aspect` = altura ÷ largura).
 * Espelha `backend/src/modules/tables/domain/background-rules.ts`.
 */
import { screenToWorld, type Camera } from './board'
import type { BoardBackground, BoardScene } from '@/types/table.types'

export const MAP_LIMITS = { minWidth: 1, maxWidth: 500, position: 10_000 } as const

/** Mesmo limite do upload da foto do personagem (o servidor recusa acima disso). */
export const MAP_IMAGE = {
  types: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  accept: 'image/jpeg,image/png,image/webp',
} as const

export type MapPlacement = Pick<BoardBackground, 'x' | 'y' | 'width'>

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
/** Centésimos de casa (igual ao servidor); `+ 0` troca o -0 por 0. */
const round2 = (value: number) => Math.round(value * 100) / 100 + 0

/** Motivo para recusar o arquivo antes de enviar, ou `null` se estiver tudo certo. */
export function mapFileError(file: { type: string; size: number }): string | null {
  if (!(MAP_IMAGE.types as readonly string[]).includes(file.type)) return 'Formato de imagem não suportado. Use JPG, PNG ou WebP.'
  if (file.size > MAP_IMAGE.maxBytes) return 'Imagem muito grande (máximo 5MB). Tente salvar em JPG ou WebP.'
  return null
}

/** Junta a mudança com a posição atual, arredonda e mantém dentro dos limites. */
export function normalizePlacement(current: MapPlacement, change: Partial<MapPlacement>): MapPlacement {
  const { minWidth, maxWidth, position } = MAP_LIMITS
  return {
    x: round2(clamp(change.x ?? current.x, -position, position)),
    y: round2(clamp(change.y ?? current.y, -position, position)),
    width: round2(clamp(change.width ?? current.width, minWidth, maxWidth)),
  }
}

/**
 * Encaixa o canto do mapa numa casa inteira. Com a largura certa (o número de
 * quadrados do mapa), a grade do mapa fica alinhada com a do tabuleiro.
 */
export function snapToCells(placement: MapPlacement): MapPlacement {
  return normalizePlacement(placement, { x: Math.round(placement.x), y: Math.round(placement.y) })
}

/** Primeiro mapa da mesa: ocupa 80% da tela, centralizado (largura em casas inteiras). */
export function initialPlacement(camera: Camera, view: { width: number; height: number }, aspect: number): MapPlacement {
  const center = screenToWorld(camera, view.width / 2, view.height / 2)
  const viewW = view.width / camera.scale
  const viewH = view.height / camera.scale
  const ratio = aspect > 0 ? aspect : 1
  // Cabe na largura e na altura da tela
  const width = clamp(Math.round(Math.min(viewW, viewH / ratio) * 0.8), MAP_LIMITS.minWidth, MAP_LIMITS.maxWidth)
  return snapToCells({ x: center.x - width / 2, y: center.y - (width * ratio) / 2, width })
}

/** Passo dos botões − / +: 1 casa nos mapas pequenos, ~10% nos grandes. */
export function resizeStep(width: number, direction: 1 | -1): number {
  const step = width < 10 ? 1 : Math.round(width * 0.1)
  return clamp(round2(width + direction * step), MAP_LIMITS.minWidth, MAP_LIMITS.maxWidth)
}

/** Muda o tamanho mantendo o centro do mapa (quase) no mesmo lugar: o canto encaixa numa casa. */
export function resizeAround(current: MapPlacement, width: number, aspect: number): MapPlacement {
  const next = clamp(width, MAP_LIMITS.minWidth, MAP_LIMITS.maxWidth)
  const ratio = aspect > 0 ? aspect : 0
  const dx = (current.width - next) / 2
  const dy = ((current.width - next) * ratio) / 2
  return snapToCells(normalizePlacement(current, { x: current.x + dx, y: current.y + dy, width: next }))
}

/** Aplica um ajuste local na cena (resposta otimista antes do servidor). */
export function patchScene(scene: BoardScene, change: Partial<MapPlacement> & { showGrid?: boolean }): BoardScene {
  const { showGrid, ...placement } = change
  return {
    showGrid: showGrid ?? scene.showGrid,
    background: scene.background ? { ...scene.background, ...normalizePlacement(scene.background, placement) } : null,
  }
}
