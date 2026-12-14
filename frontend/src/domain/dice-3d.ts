/**
 * Dados 3D da Mesa (regras puras, sem three.js): quais dados aparecem, o que vai escrito
 * em cada face, onde cada um para e quanto tempo rolam. Pedido do autor em 2026-12-14:
 * "um dado 3D rodando na tela", com todos os dados do d20 para baixo.
 *
 * O resultado vem sempre do servidor: o dado 3D só gira e para com a face sorteada virada
 * para quem olha. O d100 vira dois d10 (dezenas "00"–"90" e unidades "0"–"9"), como na mesa
 * de verdade; dados fora do comum (d3, d7…) não aparecem em 3D (ficam no cartão do resultado).
 */
import type { DieFace } from './dice-tray'

export type Dice3DKind = 'd4' | 'd6' | 'd8' | 'd10' | 'd10t' | 'd10u' | 'd12' | 'd20'

const numbers = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i))

/** O que vai escrito em cada face (a face `i` mostra `DICE3D_LABELS[kind][i]`). */
export const DICE3D_LABELS: Record<Dice3DKind, readonly string[]> = {
  d4: numbers(1, 4),
  d6: numbers(1, 6),
  d8: numbers(1, 8),
  d10: numbers(1, 10),
  d10t: Array.from({ length: 10 }, (_, i) => `${i}0`),
  d10u: numbers(0, 9),
  d12: numbers(1, 12),
  d20: numbers(1, 20),
}

/** Quantas faces tem o sólido de cada tipo. */
export const DICE3D_FACES: Record<Dice3DKind, number> = { d4: 4, d6: 6, d8: 8, d10: 10, d10t: 10, d10u: 10, d12: 12, d20: 20 }

/** "6" e "9" ganham um sublinhado nos dados em que dá para virar um no outro. */
export function underlined(kind: Dice3DKind, label: string): boolean {
  return kind !== 'd6' && (label === '6' || label === '9')
}

/** Um dado na tela: o tipo, a face que fica para cima e se ele conta no total. */
export interface Die3D {
  kind: Dice3DKind
  /** Índice da face sorteada em `DICE3D_LABELS[kind]`. */
  face: number
  /** Fora do total (o menor do `2d20kh1`): aparece apagado. */
  dropped: boolean
}

/** No máximo quantos dados rolam em 3D (o resto fica só no cartão). */
export const MAX_DICE3D = 12

const SIMPLE: Record<number, Dice3DKind> = { 4: 'd4', 6: 'd6', 8: 'd8', 10: 'd10', 12: 'd12', 20: 'd20' }

/** Dados da rolagem (já sorteados pelo servidor) → os dados 3D, na ordem. */
export function toDice3D(faces: readonly DieFace[]): Die3D[] {
  const dice: Die3D[] = []
  for (const f of faces) {
    const dropped = !f.kept
    const kind = SIMPLE[f.sides]
    // O d100 são dois dados: não cabe só um deles
    if (dice.length + (f.sides === 100 ? 2 : 1) > MAX_DICE3D) break
    if (kind) dice.push({ kind, face: f.value - 1, dropped })
    else if (f.sides === 100) {
      // 100 = "00" + "0"; 83 = "80" + "3"; 5 = "00" + "5"
      const v = f.value % 100
      dice.push({ kind: 'd10t', face: Math.floor(v / 10), dropped }, { kind: 'd10u', face: v % 10, dropped })
    }
  }
  return dice
}

/** Todos os dados da rolagem aparecem em 3D (nenhum fora do comum e no máximo `MAX_DICE3D`)? */
export function allIn3D(faces: readonly DieFace[]): boolean {
  let count = 0
  for (const f of faces) {
    if (f.sides === 100) count += 2
    else if (SIMPLE[f.sides]) count += 1
    else return false
  }
  return count <= MAX_DICE3D
}

/** Tempo do dado rolando até parar (ms); o cartão do resultado aparece depois. */
export const DICE3D_THROW_MS = 1400

/** Cada dado sai um pouquinho depois do anterior (ms), como numa mão cheia de dados. */
export const DICE3D_STAGGER_MS = 40

/** Quando o último dado para (ms): o cartão do resultado aparece aí. */
export function dice3DSettleMs(count: number): number {
  return DICE3D_THROW_MS + Math.max(count - 1, 0) * DICE3D_STAGGER_MS
}

/** Distância entre os dados parados (em raios de dado) e quantos cabem numa fileira. */
export const DICE3D_LAYOUT = { spacing: 2.4, perRow: 6 } as const

/** Onde cada dado para: fileiras de até 6, centradas no meio da tela (x para a direita, y para cima). */
export function dice3DLayout(count: number): { x: number; y: number }[] {
  const { spacing, perRow } = DICE3D_LAYOUT
  const rows = Math.ceil(count / perRow)
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow)
    const inRow = row === rows - 1 ? count - row * perRow : perRow
    const col = i - row * perRow
    return { x: (col - (inRow - 1) / 2) * spacing, y: ((rows - 1) / 2 - row) * spacing }
  })
}

/** Largura e altura ocupadas pelos dados parados (para a câmera enquadrar). */
export function dice3DBounds(count: number): { width: number; height: number } {
  const { spacing, perRow } = DICE3D_LAYOUT
  const cols = Math.min(count, perRow)
  const rows = Math.ceil(count / perRow)
  return { width: (cols - 1) * spacing + 2, height: (rows - 1) * spacing + 2 }
}

/** Curva de desaceleração (rápido no começo, parando suave no fim). */
export function easeOutCubic(t: number): number {
  const c = Math.min(Math.max(t, 0), 1)
  return 1 - (1 - c) ** 3
}

/**
 * Altura do dado enquanto rola (0 = no chão): dois quiques que diminuem, para parecer
 * jogado na mesa. `t` vai de 0 a 1.
 */
export function bounceHeight(t: number): number {
  const c = Math.min(Math.max(t, 0), 1)
  if (c < 0.45) return Math.sin((c / 0.45) * Math.PI) * 1.6
  if (c < 0.75) return Math.sin(((c - 0.45) / 0.3) * Math.PI) * 0.6
  if (c < 0.9) return Math.sin(((c - 0.75) / 0.15) * Math.PI) * 0.18
  return 0
}

/** Chave da preferência "Dados 3D" no aparelho. */
export const DICE3D_STORAGE_KEY = 'rpgmaker.dice3d'

/**
 * Dados 3D ligados? O que a pessoa escolheu em Configurações; sem escolha, ligados, menos
 * em quem pede "reduzir movimento" no aparelho (que pode ligar uma vez e pronto).
 */
export function dice3DEnabled(saved: string | null, reducedMotion: boolean): boolean {
  if (saved === 'on') return true
  if (saved === 'off') return false
  return !reducedMotion
}
