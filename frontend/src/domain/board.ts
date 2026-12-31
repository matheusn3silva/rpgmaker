/**
 * Regras de interface do tabuleiro (puras, sem Vue). A grade é infinita:
 * as posições ficam em casas (podem ser negativas) e a tela é uma "câmera"
 * que anda (arrastar) e aproxima/afasta (zoom) sobre ela.
 * As regras de permissão e de casa ocupada também são validadas no servidor
 * (`backend/src/modules/tables/domain`); aqui servem para responder na hora.
 */
import type { BoardToken, TableRole } from '@/types/table.types'

export interface Cell {
  x: number
  y: number
}

/** Ponto do tabuleiro em casas (fracionárias). */
export type Point = Cell

/**
 * Câmera: `x`/`y` = ponto do tabuleiro (em casas) no canto superior esquerdo
 * da tela; `scale` = pixels por casa (o zoom).
 */
export interface Camera {
  x: number
  y: number
  scale: number
}

export const ZOOM = { min: 14, max: 160, default: 56, step: 1.25 } as const

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export function screenToWorld(camera: Camera, sx: number, sy: number): Point {
  return { x: camera.x + sx / camera.scale, y: camera.y + sy / camera.scale }
}

export function worldToScreen(camera: Camera, wx: number, wy: number): Point {
  return { x: (wx - camera.x) * camera.scale, y: (wy - camera.y) * camera.scale }
}

/**
 * O mapa mudou de lugar na tela (abriu ou fechou o painel da esquerda e o canto dele
 * andou `dx`, `dy` px): a câmera acompanha, e o que estava à vista fica parado.
 */
export function keepOnScreen(camera: Camera, dx: number, dy: number): Camera {
  return { ...camera, x: camera.x + dx / camera.scale, y: camera.y + dy / camera.scale }
}

/**
 * Lado (px na tela) da alça de mudar o tamanho da peça: acompanha a peça (30% do
 * lado dela na tela), entre 8 e 18 px. Antes era sempre 18 px e, com pouco zoom,
 * ficava maior que a própria peça.
 */
export function resizeHandlePx(tokenScreenSide: number): number {
  return Math.min(18, Math.max(8, Math.round(tokenScreenSide * 0.3)))
}

/** Casa que contém o ponto. */
export function cellAt(point: Point): Cell {
  return { x: Math.floor(point.x), y: Math.floor(point.y) }
}

/** Arrastar a tela: o tabuleiro acompanha o mouse/dedo. */
export function panBy(camera: Camera, dxPx: number, dyPx: number): Camera {
  return { ...camera, x: camera.x - dxPx / camera.scale, y: camera.y - dyPx / camera.scale }
}

/** Zoom mantendo parado o ponto que está sob (sx, sy) — o cursor ou o meio dos dedos. */
export function zoomAt(camera: Camera, factor: number, sx: number, sy: number): Camera {
  const scale = clamp(camera.scale * factor, ZOOM.min, ZOOM.max)
  const anchor = screenToWorld(camera, sx, sy)
  return { scale, x: anchor.x - sx / scale, y: anchor.y - sy / scale }
}

/** Botões − / +: um passo de zoom em torno do meio da tela. */
export function zoomStep(camera: Camera, direction: 1 | -1, width: number, height: number): Camera {
  return zoomAt(camera, direction > 0 ? ZOOM.step : 1 / ZOOM.step, width / 2, height / 2)
}

/** Centraliza a câmera numa casa ou no meio de uma peça grande (mantendo o zoom). */
export function centerOn(cell: Cell & { size?: number }, camera: Camera, width: number, height: number): Camera {
  const half = tokenSize(cell.size) / 2
  return {
    scale: camera.scale,
    x: cell.x + half - width / 2 / camera.scale,
    y: cell.y + half - height / 2 / camera.scale,
  }
}

/**
 * Enquadra todas as peças (zoom até o padrão, nunca mais perto que isso).
 * Sem peças: casa (0, 0) no meio da tela.
 */
export function fitTokens(tokens: (Cell & { size?: number })[], width: number, height: number, margin = 2): Camera {
  if (!tokens.length) return centerOn({ x: 0, y: 0 }, { x: 0, y: 0, scale: ZOOM.default }, width, height)
  const xs = tokens.map((t) => t.x)
  const ys = tokens.map((t) => t.y)
  const minX = Math.min(...xs) - margin
  const minY = Math.min(...ys) - margin
  const spanX = Math.max(...tokens.map((t) => t.x + tokenSize(t.size))) + margin - minX
  const spanY = Math.max(...tokens.map((t) => t.y + tokenSize(t.size))) + margin - minY
  const scale = clamp(Math.min(width / spanX, height / spanY, ZOOM.default), ZOOM.min, ZOOM.max)
  return { scale, x: minX + spanX / 2 - width / 2 / scale, y: minY + spanY / 2 - height / 2 / scale }
}

/** Casas visíveis na tela (para desenhar só a parte da grade que aparece). */
export function visibleCells(camera: Camera, width: number, height: number) {
  return {
    x0: Math.floor(camera.x),
    y0: Math.floor(camera.y),
    x1: Math.ceil(camera.x + width / camera.scale),
    y1: Math.ceil(camera.y + height / camera.scale),
  }
}

// ── Tamanho da peça (espelho de tables/domain/board-rules.ts) ──

/** Lado da peça em casas: uma peça de tamanho N ocupa N×N casas a partir de (x, y). */
export const TOKEN_SIZE = { min: 1, max: 5 } as const

export function tokenSize(size: number | null | undefined): number {
  const n = typeof size === 'number' && Number.isFinite(size) ? Math.round(size) : 1
  return clamp(n, TOKEN_SIZE.min, TOKEN_SIZE.max)
}

/**
 * Tamanho ao arrastar a alça do canto da peça: o canto superior esquerdo fica parado e o
 * lado acompanha o ponto (em casas), o maior entre largura e altura, entre 1 e 5.
 */
export function sizeFromCorner(origin: Cell, point: Point): number {
  return tokenSize(Math.max(point.x - origin.x, point.y - origin.y))
}

/** As duas áreas dividem alguma casa? */
export function overlaps(a: Cell & { size?: number }, b: Cell & { size?: number }): boolean {
  const sa = tokenSize(a.size)
  const sb = tokenSize(b.size)
  return a.x < b.x + sb && b.x < a.x + sa && a.y < b.y + sb && b.y < a.y + sa
}

/** A área (casa ou peça grande) já tem outra peça? (`ignoreId` = a peça que está se movendo) */
export function isOccupied(area: Cell & { size?: number }, tokens: (Cell & { id: number; size?: number })[], ignoreId?: number): boolean {
  return tokens.some((t) => t.id !== ignoreId && overlaps(area, t))
}

/** Passo de uma seta do teclado (ou `null` se a tecla não move). */
export function arrowStep(key: string): Cell | null {
  const steps: Record<string, Cell> = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
  }
  return steps[key] ?? null
}

/** Mestre controla todas as peças; o Jogador, só as suas (igual ao servidor). */
export function canControlToken(role: TableRole, token: Pick<BoardToken, 'ownerId'>, userId: number | undefined): boolean {
  return role === 'MESTRE' || token.ownerId === userId
}

/**
 * Quem vê a Vida da peça: quem a controla (Mestre ou dono) sempre; os outros,
 * só a de personagens de jogador. Criaturas e NPCs (peças sem ficha de personagem) escondem a Vida da mesa.
 */
export function hpVisible(token: Pick<BoardToken, 'character' | 'maxHp'>, viewerControls: boolean): boolean {
  if (token.maxHp <= 0) return false
  return viewerControls || token.character !== null
}

// ── Listas de peças (imutáveis: sempre devolvem uma lista nova) ──

export function patchToken<T extends { id: number }>(tokens: T[], id: number, patch: Partial<T>): T[] {
  return tokens.map((t) => (t.id === id ? { ...t, ...patch } : t))
}

/** Adiciona ou substitui (pelo id). */
export function upsertById<T extends { id: number }>(items: T[], item: T): T[] {
  return items.some((t) => t.id === item.id) ? items.map((t) => (t.id === item.id ? item : t)) : [...items, item]
}

export function withoutIds<T extends { id: number }>(items: T[], ids: number[]): T[] {
  return items.filter((t) => !ids.includes(t.id))
}

// ── Recursos (Vida/Centelha) ──

/** Porcentagem da barra (0–100). */
export function resourcePercent(value: number, max: number): number {
  if (max <= 0) return 0
  return clamp(Math.round((value / max) * 100), 0, 100)
}

/** Cor da barra de Vida: verde, amarela (≤ 50%) ou vermelha (≤ 25%). */
export function hpTone(value: number, max: number): 'ok' | 'hurt' | 'critical' {
  const percent = resourcePercent(value, max)
  if (percent <= 25) return 'critical'
  if (percent <= 50) return 'hurt'
  return 'ok'
}

/** Vida/Centelha digitada ou somada: inteira, entre 0 e o máximo. */
export function clampResource(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0
  return clamp(Math.round(value), 0, Math.max(max, 0))
}

/**
 * Nome para uma criatura nova sem repetir as que já estão no tabuleiro:
 * "Lobo" → "Lobo 2" → "Lobo 3"… (duplicar "Lobo 2" também gera o próximo número).
 */
export function nextCreatureName(name: string, tokens: { name: string; character: unknown }[]): string {
  const base = name.trim().replace(/\s+\d+$/, '') || name.trim()
  const lower = base.toLowerCase()
  /** Número de cada criatura com o mesmo nome ("Lobo" = 1, "Lobo 3" = 3). */
  const used = tokens
    .filter((t) => t.character === null)
    .map((t) => t.name.trim().toLowerCase())
    .map((n) => (n === lower ? 1 : n.startsWith(`${lower} `) && /^\d+$/.test(n.slice(lower.length + 1)) ? Number(n.slice(lower.length + 1)) : 0))
    .filter((n) => n > 0)
  if (!used.length) return name.trim()
  return `${base} ${Math.max(...used) + 1}`.slice(0, 50)
}
