/**
 * Animação das rolagens da Mesa (regras puras). A bandeja de dados da barra de ferramentas
 * saiu em 2026-12-14 (pedido do autor): os dados ficam no chat e na fórmula.
 * Quem sorteia é sempre o servidor: a animação só "gira" números aleatórios
 * até o resultado chegar e então mostra os dados de verdade.
 */
import type { RollResult } from '@/types/play.types'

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

/** Número aleatório só para a animação (nunca é o resultado). */
export function randomFace(sides: number, random: () => number = Math.random): number {
  return 1 + Math.floor(random() * sides)
}

/**
 * Formato do dado desenhado. Dados maiores que o d20 (d22, d100…) usam o desenho do d20
 * (pedido do autor em 2026-12-14); os menores fora do comum (d3, d7…) ficam redondos.
 */
export function dieShape(sides: number): DieShape {
  if (sides > 20) return 'd20'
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
