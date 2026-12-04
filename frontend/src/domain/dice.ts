/**
 * Dados no chat (puros, sem Vue). Quem rola é o servidor; aqui só
 * reconhecemos o que o jogador digitou e descrevemos o resultado.
 */
import type { ChatMessage, RollResult } from '@/types/play.types'

/** Dados dos botões rápidos e da escolha de dado das perícias (iguais ao servidor). */
export const ROLL_DICE = [4, 6, 8, 10, 12, 20, 100] as const
export const DEFAULT_ROLL_DIE = 20

/**
 * Perícia: `1dX + valor` (modelo provisório da D3, igual a `backend/.../roll-rules.ts`).
 * Aqui serve para mostrar a fórmula antes de rolar.
 */
export function proficiencyFormula(value: number, sides: number): string {
  if (value > 0) return `1d${sides}+${value}`
  if (value < 0) return `1d${sides}-${Math.abs(value)}`
  return `1d${sides}`
}

/** Parece uma fórmula de dados? (`2d6+3`, `d20`, `4d6kh3`) */
export function looksLikeFormula(text: string): boolean {
  const compact = text.replace(/\s+/g, '').toLowerCase()
  return /^[+-]?(\d*d(\d+|%)(k[hl]\d+)?|\d+)([+-](\d*d(\d+|%)(k[hl]\d+)?|\d+))*$/.test(compact) && compact.includes('d')
}

export type ChatInput = { kind: 'roll'; formula: string; label?: string } | { kind: 'text'; text: string }

/**
 * O que o jogador digitou no chat:
 *  - `/r 2d6+3 Dano` ou `/rolar 2d6+3` → rolagem (com nome opcional);
 *  - só a fórmula (`1d20+5`) → rolagem;
 *  - o resto → mensagem de texto.
 */
export function parseChatInput(raw: string): ChatInput {
  const text = raw.trim()
  const command = text.match(/^\/(?:r|rolar|roll)\s+(\S+)(?:\s+(.+))?$/i)
  if (command) return { kind: 'roll', formula: command[1]!, ...(command[2] ? { label: command[2].trim() } : {}) }
  if (looksLikeFormula(text)) return { kind: 'roll', formula: text.replace(/\s+/g, '') }
  return { kind: 'text', text }
}

/** "4 + 5 + 3 = 12" (para leitor de tela e para o histórico). */
export function describeRoll(roll: RollResult): string {
  const parts = roll.terms.map((t, i) => {
    const sign = t.sign < 0 ? '− ' : i === 0 ? '' : '+ '
    if (t.kind === 'flat') return `${sign}${t.value}`
    const dice = t.rolls.map((r, j) => (t.kept[j] ? String(r) : `(${r})`)).join(', ')
    return `${sign}${t.count}d${t.sides}${t.keep ? t.keep.mode + t.keep.count : ''} [${dice}]`
  })
  return `${parts.join(' ')} = ${roll.total}`
}

/**
 * d20 sozinho que tirou 20 (crítico) ou 1 (falha crítica), para destacar no chat.
 * Só vale quando há exatamente um d20 contando.
 */
export function naturalResult(roll: RollResult): 'critical' | 'fumble' | null {
  const dice = roll.terms.filter((t) => t.kind === 'dice')
  if (dice.length !== 1) return null
  const [term] = dice
  if (!term || term.kind !== 'dice' || term.sides !== 20) return null
  const kept = term.rolls.filter((_, i) => term.kept[i])
  if (kept.length !== 1) return null
  if (kept[0] === 20) return 'critical'
  if (kept[0] === 1) return 'fumble'
  return null
}

/** Hora da mensagem (ex.: "21:07"). */
export function messageTime(message: Pick<ChatMessage, 'createdAt'>): string {
  const date = new Date(message.createdAt)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}
