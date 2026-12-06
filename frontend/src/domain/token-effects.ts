import type { TestMode } from '@/domain/test-rules'
import type { EffectInput, TokenEffect } from '@/types/table.types'

/**
 * Combate na Mesa: escudo, dano/cura e efeitos (buffs/debuffs) da peça.
 * Espelho de `tables/domain/token-effects.ts` no backend (quem decide é o servidor;
 * aqui é para mostrar e validar antes de enviar).
 */
export const EFFECT_LIMITS = { perToken: 12, name: 30, modifier: 999, amount: 9999 } as const

export const EFFECT_KIND_LABELS: Record<TokenEffect['kind'], string> = { BUFF: 'Bom (buff)', DEBUFF: 'Ruim (debuff)' }

export const EFFECT_TEST_LABELS: Record<NonNullable<TokenEffect['test']>, string> = {
  VANTAGEM: 'Vantagem nos testes',
  DESVANTAGEM: 'Desvantagem nos testes',
}

/** Modelos prontos: o formulário vem preenchido e dá para mudar antes de pôr. */
export const EFFECT_PRESETS: readonly EffectInput[] = [
  { name: 'Envenenado', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: 'DESVANTAGEM' },
  { name: 'Sangrando', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: null },
  { name: 'Queimando', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: null },
  { name: 'Atordoado', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: 'DESVANTAGEM' },
  { name: 'Cego', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: 'DESVANTAGEM' },
  { name: 'Amedrontado', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: 'DESVANTAGEM' },
  { name: 'Caído', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: null },
  { name: 'Enfraquecido', kind: 'DEBUFF', maxHp: -5, maxSpark: 0, test: null },
  { name: 'Abençoado', kind: 'BUFF', maxHp: 0, maxSpark: 0, test: 'VANTAGEM' },
  { name: 'Concentrado', kind: 'BUFF', maxHp: 0, maxSpark: 0, test: 'VANTAGEM' },
  { name: 'Fortalecido', kind: 'BUFF', maxHp: 5, maxSpark: 0, test: null },
  { name: 'Inspirado', kind: 'BUFF', maxHp: 0, maxSpark: 3, test: null },
  { name: 'Regenerando', kind: 'BUFF', maxHp: 0, maxSpark: 0, test: null },
  { name: 'Invisível', kind: 'BUFF', maxHp: 0, maxSpark: 0, test: 'VANTAGEM' },
]

export function emptyEffect(): EffectInput {
  return { name: '', kind: 'DEBUFF', maxHp: 0, maxSpark: 0, test: null }
}

/** Erro do formulário de efeito, ou `null` se dá para enviar. */
export function effectError(input: EffectInput): string | null {
  if (!input.name.trim()) return 'Dê um nome ao efeito'
  if (input.name.trim().length > EFFECT_LIMITS.name) return `O nome pode ter até ${EFFECT_LIMITS.name} caracteres`
  for (const [value, label] of [
    [input.maxHp, 'Vida'],
    [input.maxSpark, 'Centelha'],
  ] as const) {
    if (!Number.isInteger(value)) return `Modificador de ${label} inválido`
    if (Math.abs(value) > EFFECT_LIMITS.modifier) return `Modificador de ${label} alto demais`
  }
  return null
}

/** Pronto para enviar: nome aparado e sem Centelha nas criaturas. */
export function effectPayload(input: EffectInput, hasSpark: boolean): EffectInput {
  return { ...input, name: input.name.trim(), maxSpark: hasSpark ? input.maxSpark : 0 }
}

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)

/** O que o efeito faz, em poucas palavras ("Vida máx. +5 · Desvantagem nos testes"). */
export function effectSummary(effect: Pick<TokenEffect, 'maxHp' | 'maxSpark' | 'test'>): string {
  const parts: string[] = []
  if (effect.maxHp) parts.push(`Vida máx. ${signed(effect.maxHp)}`)
  if (effect.maxSpark) parts.push(`Centelha máx. ${signed(effect.maxSpark)}`)
  if (effect.test) parts.push(EFFECT_TEST_LABELS[effect.test])
  return parts.join(' · ')
}

/** Vantagem e desvantagem (escolhida ou dos efeitos) se anulam, como no servidor. */
export function testModeWithEffects(requested: TestMode, effects: Pick<TokenEffect, 'test'>[]): TestMode {
  const advantage = requested === 'VANTAGEM' || effects.some((e) => e.test === 'VANTAGEM')
  const disadvantage = requested === 'DESVANTAGEM' || effects.some((e) => e.test === 'DESVANTAGEM')
  if (advantage && disadvantage) return 'NORMAL'
  if (advantage) return 'VANTAGEM'
  if (disadvantage) return 'DESVANTAGEM'
  return 'NORMAL'
}

/** Efeitos que mexem nos testes. */
export function testEffects<T extends Pick<TokenEffect, 'test'>>(effects: T[]): T[] {
  return effects.filter((e) => e.test !== null)
}

/**
 * Barra de Vida com escudo: o escudo (cinza) vem logo depois da Vida. Se Vida + escudo
 * passar do máximo, a barra inteira passa a valer Vida + escudo. Porcentagens de 0 a 100.
 */
export function hpWithShield(hp: number, shield: number, maxHp: number): { hp: number; shield: number } {
  const total = Math.max(maxHp, hp + Math.max(shield, 0))
  if (total <= 0) return { hp: 0, shield: 0 }
  const hpPercent = (Math.max(hp, 0) / total) * 100
  const shieldPercent = (Math.max(shield, 0) / total) * 100
  return { hp: Math.round(hpPercent * 10) / 10, shield: Math.round(shieldPercent * 10) / 10 }
}

/** Dano/cura digitado: inteiro de 1 até o limite, ou `null`. */
export function hitAmount(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(String(value ?? '').trim())
  if (!Number.isFinite(n)) return null
  const rounded = Math.round(n)
  return rounded >= 1 && rounded <= EFFECT_LIMITS.amount ? rounded : null
}
