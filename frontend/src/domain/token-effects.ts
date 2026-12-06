import type { TestMode } from '@/domain/test-rules'
import type { EffectInput, TokenEffect } from '@/types/table.types'

/**
 * Combate na Mesa: escudo, dano/cura e efeitos (buffs/debuffs) da peça.
 * Espelho de `tables/domain/token-effects.ts` no backend (quem decide é o servidor;
 * aqui é para mostrar e validar antes de enviar).
 */
export const EFFECT_LIMITS = { perToken: 12, name: 30, modifier: 999, amount: 9999, perTurn: 999, turns: 99 } as const

export const EFFECT_KIND_LABELS: Record<TokenEffect['kind'], string> = { BUFF: 'Bom (buff)', DEBUFF: 'Ruim (debuff)' }

export const EFFECT_TEST_LABELS: Record<NonNullable<TokenEffect['test']>, string> = {
  VANTAGEM: 'Vantagem nos testes',
  DESVANTAGEM: 'Desvantagem nos testes',
}

/** Modelo pronto (o formulário vem preenchido e dá para mudar antes de pôr). */
const preset = (name: string, kind: TokenEffect['kind'], over: Partial<EffectInput> = {}): EffectInput => ({
  name,
  kind,
  maxHp: 0,
  maxSpark: 0,
  test: null,
  perTurn: 0,
  turns: null,
  ...over,
})

/**
 * Modelos prontos. Os de dano/cura por turno e as durações são sugestões: o Mestre pode mudar
 * antes de pôr. Por turno = no início do turno do alvo; duração = turnos do alvo.
 */
export const EFFECT_PRESETS: readonly EffectInput[] = [
  preset('Envenenado', 'DEBUFF', { test: 'DESVANTAGEM', perTurn: -2, turns: 3 }),
  preset('Sangrando', 'DEBUFF', { perTurn: -2, turns: 3 }),
  preset('Queimando', 'DEBUFF', { perTurn: -3, turns: 2 }),
  preset('Atordoado', 'DEBUFF', { test: 'DESVANTAGEM', turns: 1 }),
  preset('Cego', 'DEBUFF', { test: 'DESVANTAGEM', turns: 2 }),
  preset('Amedrontado', 'DEBUFF', { test: 'DESVANTAGEM', turns: 2 }),
  preset('Caído', 'DEBUFF'),
  preset('Enfraquecido', 'DEBUFF', { maxHp: -5 }),
  preset('Abençoado', 'BUFF', { test: 'VANTAGEM', turns: 3 }),
  preset('Concentrado', 'BUFF', { test: 'VANTAGEM' }),
  preset('Fortalecido', 'BUFF', { maxHp: 5 }),
  preset('Inspirado', 'BUFF', { maxSpark: 3 }),
  preset('Regenerando', 'BUFF', { perTurn: 2, turns: 3 }),
  preset('Invisível', 'BUFF', { test: 'VANTAGEM' }),
]

export function emptyEffect(): EffectInput {
  return preset('', 'DEBUFF')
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
  if (!Number.isInteger(input.perTurn)) return 'Dano/cura por turno inválido'
  if (Math.abs(input.perTurn) > EFFECT_LIMITS.perTurn) return 'Dano/cura por turno alto demais'
  if (input.turns !== null && (!Number.isInteger(input.turns) || input.turns < 1 || input.turns > EFFECT_LIMITS.turns)) {
    return `A duração vai de 1 a ${EFFECT_LIMITS.turns} turnos`
  }
  return null
}

/** Pronto para enviar: nome aparado e sem Centelha nas criaturas. */
export function effectPayload(input: EffectInput, hasSpark: boolean): EffectInput {
  return { ...input, name: input.name.trim(), maxSpark: hasSpark ? input.maxSpark : 0 }
}

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)

/** "2 de dano por turno" / "1 turno": o que o efeito faz na batalha. */
export function turnsLabel(turns: number): string {
  return `${turns} ${turns === 1 ? 'turno' : 'turnos'}`
}

/** O que o efeito faz, em poucas palavras ("Vida máx. +5 · Desvantagem nos testes · 2 de dano por turno · 3 turnos"). */
export function effectSummary(effect: Pick<TokenEffect, 'maxHp' | 'maxSpark' | 'test'> & Partial<Pick<TokenEffect, 'perTurn' | 'turns'>>): string {
  const parts: string[] = []
  if (effect.maxHp) parts.push(`Vida máx. ${signed(effect.maxHp)}`)
  if (effect.maxSpark) parts.push(`Centelha máx. ${signed(effect.maxSpark)}`)
  if (effect.test) parts.push(EFFECT_TEST_LABELS[effect.test])
  if (effect.perTurn) parts.push(`${Math.abs(effect.perTurn)} de ${effect.perTurn < 0 ? 'dano' : 'cura'} por turno`)
  if (effect.turns) parts.push(turnsLabel(effect.turns))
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
