/**
 * Bandeja de dados da Mesa e animação das rolagens (regras puras).
 * Quem sorteia é sempre o servidor: a animação só "gira" números aleatórios
 * até o resultado chegar e então mostra os dados de verdade.
 */
import type { RollResult } from '@/types/play.types'
import { ROLL_DICE } from './dice'

export const DICE_TRAY = { minCount: 1, maxCount: 20, sides: ROLL_DICE } as const

/** Quantos dados aparecem na animação (o resto vira "+N"). */
export const MAX_ANIMATED_DICE = 12

/** Tempo mínimo dos dados rolando antes de mostrar o resultado (ms). */
export const TUMBLE_MS = 900
/** Quanto tempo o resultado fica na tela (ms). */
export const RESULT_MS = 3200

export interface DieFace {
  sides: number
  value: number
  /** Conta no total? (no `2d20kh1`, o menor fica de fora) */
  kept: boolean
}

export type DieShape = 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20' | 'round'

/** Quantidade digitada → inteiro entre 1 e 20. */
export function clampDiceCount(value: unknown): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return DICE_TRAY.minCount
  return Math.min(Math.max(n, DICE_TRAY.minCount), DICE_TRAY.maxCount)
}

/** `3` dados de `6` lados → `3d6`. */
export function trayFormula(count: number, sides: number): string {
  return `${clampDiceCount(count)}d${sides}`
}

/** Linhas de uma rolagem repetida que cabem na animação (o resto fica no chat). */
export const MAX_ANIMATED_LINES = 6
/** Dados por linha na animação da rolagem repetida (o resto vira "+N"). */
export const MAX_LINE_DICE = 6

/** Uma repetição de `3#1d20+3`: os dados e o total dela. */
export interface RollLine {
  faces: DieFace[]
  total: number
}

/** Dados de uma rolagem só (sem olhar as repetições). */
function termFaces(roll: RollResult): DieFace[] {
  return roll.terms.flatMap((t) => (t.kind === 'dice' ? t.rolls.map((value, i) => ({ sides: t.sides, value, kept: t.kept[i] ?? true })) : []))
}

/**
 * Dados de uma rolagem, na ordem, para desenhar (números somados ficam de fora).
 * Na repetida (`3#1d20+3`), os dados de todas as repetições.
 */
export function rollFaces(roll: RollResult): DieFace[] {
  return roll.repeat?.length ? roll.repeat.flatMap(termFaces) : termFaces(roll)
}

/** Rolagem repetida → uma linha por repetição, cada uma com o seu total (`null` = rolagem comum). */
export function rollLines(roll: RollResult): RollLine[] | null {
  return roll.repeat?.length ? roll.repeat.map((r) => ({ faces: termFaces(r), total: r.total })) : null
}

/** Dados "em branco" enquanto o servidor sorteia (a bandeja já sabe quantos e de quantos lados). */
export function pendingFaces(count: number, sides: number): DieFace[] {
  return Array.from({ length: clampDiceCount(count) }, () => ({ sides, value: sides, kept: true }))
}

/** Número aleatório só para a animação (nunca é o resultado). */
export function randomFace(sides: number, random: () => number = Math.random): number {
  return 1 + Math.floor(random() * sides)
}

/** Formato do dado desenhado (d100 e dados fora do comum ficam redondos). */
export function dieShape(sides: number): DieShape {
  const shapes: Record<number, DieShape> = { 4: 'd4', 6: 'd6', 8: 'd8', 10: 'd10', 12: 'd12', 20: 'd20' }
  return shapes[sides] ?? 'round'
}

/** 20 natural no d20 = destaque bom; 1 = destaque ruim. */
export function faceTone(face: DieFace): 'critical' | 'fumble' | null {
  if (face.sides !== 20 || !face.kept) return null
  if (face.value === 20) return 'critical'
  if (face.value === 1) return 'fumble'
  return null
}
