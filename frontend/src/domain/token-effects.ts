import type { IconName } from '@/components/ui/AppIcon.vue'
import type { TestMode } from '@/domain/test-rules'
import type { EffectIcon, EffectInput, TokenEffect } from '@/types/table.types'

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

/** Um efeito pronto: só o ícone, o nome e o tipo. */
export interface EffectPreset {
  id: EffectIcon
  icon: IconName
  name: string
  kind: TokenEffect['kind']
}

/**
 * Efeitos prontos (pedido do autor em 2026-12-13): são só ícones. Turnos, dano/cura por
 * turno e o resto quem põe o efeito decide (o jogador ou o Mestre). Os ids são a lista do
 * servidor (`EFFECT_ICONS`), na mesma ordem.
 */
export const EFFECT_PRESETS: readonly EffectPreset[] = [
  { id: 'poison', icon: 'flask', name: 'Envenenado', kind: 'DEBUFF' },
  { id: 'bleed', icon: 'droplet', name: 'Sangrando', kind: 'DEBUFF' },
  { id: 'burn', icon: 'flame', name: 'Queimando', kind: 'DEBUFF' },
  { id: 'freeze', icon: 'snowflake', name: 'Congelado', kind: 'DEBUFF' },
  { id: 'stun', icon: 'zap', name: 'Atordoado', kind: 'DEBUFF' },
  { id: 'blind', icon: 'eye-off', name: 'Cego', kind: 'DEBUFF' },
  { id: 'fear', icon: 'frown', name: 'Amedrontado', kind: 'DEBUFF' },
  { id: 'prone', icon: 'arrow-down-line', name: 'Caído', kind: 'DEBUFF' },
  { id: 'weak', icon: 'trending-down', name: 'Enfraquecido', kind: 'DEBUFF' },
  { id: 'curse', icon: 'skull', name: 'Amaldiçoado', kind: 'DEBUFF' },
  { id: 'blessed', icon: 'sparkles', name: 'Abençoado', kind: 'BUFF' },
  { id: 'focus', icon: 'target', name: 'Concentrado', kind: 'BUFF' },
  { id: 'strong', icon: 'trending-up', name: 'Fortalecido', kind: 'BUFF' },
  { id: 'protected', icon: 'shield', name: 'Protegido', kind: 'BUFF' },
  { id: 'regen', icon: 'heart', name: 'Regenerando', kind: 'BUFF' },
  { id: 'invisible', icon: 'ghost', name: 'Invisível', kind: 'BUFF' },
  { id: 'haste', icon: 'wind', name: 'Acelerado', kind: 'BUFF' },
  { id: 'inspired', icon: 'sun', name: 'Inspirado', kind: 'BUFF' },
]

const PRESET_BY_ID = new Map(EFFECT_PRESETS.map((p) => [p.id, p]))

/** Desenho do ícone do efeito (`null` = sem ícone: a bolinha mostra a inicial do nome). */
export function effectIconName(icon: EffectIcon | null): IconName | null {
  return (icon && PRESET_BY_ID.get(icon)?.icon) || null
}

export function emptyEffect(): EffectInput {
  return { name: '', kind: 'DEBUFF', icon: null, maxHp: 0, maxSpark: 0, test: null, perTurn: 0, turns: null, skipTurn: false }
}

/**
 * Escolher um ícone pronto: ele traz o nome e o tipo, a não ser que o nome já tenha sido
 * mudado à mão (aí só o ícone muda). Tocar de novo no mesmo ícone tira o ícone.
 */
export function pickPreset(form: EffectInput, id: EffectIcon): EffectInput {
  const preset = PRESET_BY_ID.get(id)
  if (!preset) return form
  if (form.icon === id) return { ...form, icon: null }
  const typedName = form.name.trim() !== '' && form.name !== (form.icon && PRESET_BY_ID.get(form.icon)?.name)
  return typedName ? { ...form, icon: id } : { ...form, icon: id, name: preset.name, kind: preset.kind }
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

/**
 * O formulário guarda o que os campos devolvem (às vezes texto): números de verdade, para
 * validar e enviar. Duração vazia = até alguém tirar.
 */
export function effectFromForm(form: EffectInput): EffectInput {
  return {
    ...form,
    maxHp: Number(form.maxHp) || 0,
    maxSpark: Number(form.maxSpark) || 0,
    perTurn: Number(form.perTurn) || 0,
    turns: form.turns === null ? null : Number(form.turns),
  }
}

/** Pronto para enviar: nome aparado, sem Centelha nas criaturas (o ícone vai junto). */
export function effectPayload(input: EffectInput, hasSpark: boolean): EffectInput {
  return { ...input, name: input.name.trim(), maxSpark: hasSpark ? input.maxSpark : 0 }
}

/** O efeito que faz a peça pular o turno na batalha (o servidor passa a vez sozinho). */
export const SKIP_TURN_LABEL = 'Perde a vez'

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)

/** "2 de dano por turno" ou "1 de cura por turno" (`perTurn` negativo = dano). */
export function perTurnLabel(perTurn: number): string {
  return `${Math.abs(perTurn)} de ${perTurn < 0 ? 'dano' : 'cura'} por turno`
}

/** "1 turno" / "3 turnos": a duração do efeito na batalha. */
export function turnsLabel(turns: number): string {
  return `${turns} ${turns === 1 ? 'turno' : 'turnos'}`
}

type EffectNumbers = Pick<TokenEffect, 'maxHp' | 'maxSpark' | 'test'> & Partial<Pick<TokenEffect, 'perTurn' | 'turns' | 'skipTurn'>>

/** O que o efeito faz, uma parte por linha ("Perde a vez", "2 de dano por turno", "3 turnos", "Vida máx. +5"…). */
export function effectDetails(effect: EffectNumbers): string[] {
  const parts: string[] = []
  if (effect.skipTurn) parts.push(SKIP_TURN_LABEL)
  if (effect.perTurn) parts.push(perTurnLabel(effect.perTurn))
  if (effect.turns) parts.push(turnsLabel(effect.turns))
  if (effect.maxHp) parts.push(`Vida máx. ${signed(effect.maxHp)}`)
  if (effect.maxSpark) parts.push(`Centelha máx. ${signed(effect.maxSpark)}`)
  if (effect.test) parts.push(EFFECT_TEST_LABELS[effect.test])
  return parts
}

/** O que o efeito faz, numa linha ("2 de dano por turno · 3 turnos · Vida máx. +5"). */
export function effectSummary(effect: EffectNumbers): string {
  return effectDetails(effect).join(' · ')
}

/** Dica do ícone (pedido do autor): "Sangrando - 3 turnos", ou só o nome sem duração. */
export function effectTooltip(effect: Pick<TokenEffect, 'name' | 'turns'>): string {
  return effect.turns ? `${effect.name} - ${turnsLabel(effect.turns)}` : effect.name
}

/** Para o leitor de tela: a dica e, se houver, "perde a vez" e o dano ou a cura por turno. */
export function effectAriaLabel(effect: Pick<TokenEffect, 'name' | 'turns' | 'perTurn' | 'skipTurn'>): string {
  const parts = [effectTooltip(effect)]
  if (effect.skipTurn) parts.push(SKIP_TURN_LABEL.toLowerCase())
  if (effect.perTurn) parts.push(perTurnLabel(effect.perTurn))
  return parts.join(', ')
}

/** Selo do dano/cura por turno no canto do ícone ("−3" ou "+2"; `null` = nenhum). */
export function perTurnBadge(perTurn: number): string | null {
  if (!perTurn) return null
  return perTurn < 0 ? `−${Math.abs(perTurn)}` : `+${perTurn}`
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
