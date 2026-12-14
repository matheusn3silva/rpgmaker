/**
 * Lugar e altura das janelas da Mesa (painéis e cartão da peça), escolhidos
 * por quem joga e guardados no navegador. Regras puras: sem DOM.
 *
 * - Computador: a janela pode ser arrastada pelo título e ter a altura mudada
 *   pela alça de baixo. A largura não muda (o conteúdo foi feito para ela).
 * - Celular: a janela é uma gaveta que sobe de baixo; só a altura muda (alça de cima).
 */
export interface PanelPlace {
  /** Canto superior esquerdo, em px da tela. */
  x: number
  y: number
}

export interface PanelLayout {
  /** Computador: onde a janela foi posta (`null` = lugar de sempre). */
  place: PanelPlace | null
  /** Computador: altura escolhida (`null` = a do conteúdo). */
  height: number | null
  /** Celular: altura da gaveta (`null` = a de sempre). */
  sheetHeight: number | null
}

interface Size {
  width: number
  height: number
}

export const PANEL_LAYOUT = {
  /** Menor altura: cabe o título e algumas linhas. */
  minHeight: 160,
  /** Folga até a borda da tela. */
  margin: 8,
  /** A gaveta do celular vai até 90% da tela. */
  maxSheetRatio: 0.9,
  /** Passo das setas do teclado nas alças (px). */
  keyStep: 24,
} as const

export const EMPTY_LAYOUT: PanelLayout = { place: null, height: null, sheetHeight: null }

export const layoutStorageKey = (key: string) => `rpgmaker.table.layout.${key}`

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const positive = (value: unknown): number | null => (finite(value) && value > 0 ? Math.round(value) : null)

/** Lê o que foi salvo; o que estiver estragado volta ao padrão. */
export function readLayout(raw: string | null): PanelLayout {
  if (!raw) return { ...EMPTY_LAYOUT }
  try {
    const parsed = JSON.parse(raw) as Partial<Record<keyof PanelLayout, unknown>> | null
    if (!parsed || typeof parsed !== 'object') return { ...EMPTY_LAYOUT }
    const place = parsed.place as Partial<PanelPlace> | null | undefined
    return {
      place: place && finite(place.x) && finite(place.y) ? { x: Math.round(place.x), y: Math.round(place.y) } : null,
      height: positive(parsed.height),
      sheetHeight: positive(parsed.sheetHeight),
    }
  } catch {
    return { ...EMPTY_LAYOUT }
  }
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max))

/** Mantém a janela inteira dentro da tela (se ela for maior que a tela, fica presa no alto/à esquerda). */
export function clampPlace(place: PanelPlace, panel: Size, viewport: Size): PanelPlace {
  const m = PANEL_LAYOUT.margin
  return {
    x: Math.round(clamp(place.x, m, viewport.width - panel.width - m)),
    y: Math.round(clamp(place.y, m, viewport.height - panel.height - m)),
  }
}

/** Altura no computador: do mínimo até a borda de baixo da tela (a partir de onde a janela começa). */
export function clampHeight(height: number, top: number, viewportHeight: number): number {
  return Math.round(clamp(height, PANEL_LAYOUT.minHeight, viewportHeight - top - PANEL_LAYOUT.margin))
}

/** Altura da gaveta do celular: do mínimo até 90% da tela. */
export function clampSheetHeight(height: number, viewportHeight: number): number {
  return Math.round(clamp(height, PANEL_LAYOUT.minHeight, viewportHeight * PANEL_LAYOUT.maxSheetRatio))
}

/** A pessoa mudou alguma coisa? (mostra o botão de voltar ao padrão) */
export function isCustomLayout(layout: PanelLayout): boolean {
  return layout.place !== null || layout.height !== null || layout.sheetHeight !== null
}

// ── Painéis encaixados da Mesa (gaveta da esquerda e chat da direita) ──

/** A partir daqui é "computador" (igual ao `sm:` do Tailwind): painéis nas laterais; abaixo, gavetas. */
export const DESKTOP_QUERY = '(min-width: 640px)'

/** `left`: a gaveta das funções (Peças, Ficha…); `right`: o chat e os dados. */
export type DockSide = 'left' | 'right'

/**
 * Largura dos painéis encaixados no computador. Cada lado guarda a sua (vale para
 * todos os painéis daquele lado). O mapa nunca fica mais estreito que `minMap`.
 */
export const DOCK_WIDTH = {
  left: { min: 300, max: 560 },
  right: { min: 280, max: 480 },
  minMap: 320,
  /** Passo das setas do teclado na alça (px). */
  keyStep: 24,
} as const

export const dockWidthKey = (side: DockSide) => `rpgmaker.table.width.${side}`

/** Largura inicial, que acompanha a tela: gaveta de 320 a 380 px; chat de 300 a 350 px. */
export function defaultDockWidth(side: DockSide, viewportWidth: number): number {
  const size = viewportWidth >= 1536 ? 2 : viewportWidth >= 1280 ? 1 : 0
  return side === 'left' ? [320, 352, 380][size]! : [300, 320, 350][size]!
}

/** Entre o mínimo e o máximo do lado, sem deixar o mapa mais estreito que `minMap`. */
export function clampDockWidth(width: number, side: DockSide, viewportWidth: number): number {
  const { min, max } = DOCK_WIDTH[side]
  return Math.round(clamp(width, min, Math.min(max, viewportWidth - DOCK_WIDTH.minMap)))
}

/** Lê a largura salva; o que estiver estragado volta ao padrão (`null`). */
export function readDockWidth(raw: string | null): number | null {
  if (!raw) return null
  const width = Number(raw)
  return Number.isFinite(width) && width > 0 ? Math.round(width) : null
}
