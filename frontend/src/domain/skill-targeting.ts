import type { EffectIcon, EffectInput } from '@/types/table.types'
import { EFFECT_LIMITS, EFFECT_PRESETS, effectError, effectFromForm, effectPayload, effectSummary } from './token-effects'

/**
 * Alvos e efeito da habilidade (pedido do autor em 2026-12-14: "ao clicar usar em uma habilidade
 * com efeito, escolhemos quais peças serão afetadas, já definido dano/cura ou pular turno").
 * Espelho de `tables/domain/skill-targeting.ts` no backend.
 *
 * - `roll`: o que o dado da habilidade (o da descrição) faz em cada alvo: tira Vida (o escudo
 *   primeiro), devolve Vida ou só aparece no chat.
 * - `effect`: efeito pronto posto em cada alvo (o mesmo formulário da aba Combate).
 * - `null` = sem alvos: a habilidade funciona como antes. A passiva nunca tem alvos.
 */

export const SKILL_TARGET_ROLLS = ['DANO', 'CURA', 'NENHUM'] as const
export type SkillTargetRoll = (typeof SKILL_TARGET_ROLLS)[number]

/** Peças de uma vez num uso (o servidor confere o mesmo). */
export const SKILL_TARGETS_MAX = 20

export interface SkillTargeting {
  roll: SkillTargetRoll
  effect: EffectInput | null
}

export const TARGET_ROLL_LABELS: Record<SkillTargetRoll, string> = {
  DANO: 'Tira Vida (dano)',
  CURA: 'Devolve Vida (cura)',
  NENHUM: 'Só aparece no chat',
}

export const TARGET_ROLL_OPTIONS = SKILL_TARGET_ROLLS.map((value) => ({ value, label: TARGET_ROLL_LABELS[value] }))

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const isTargetRoll = (value: unknown): value is SkillTargetRoll => (SKILL_TARGET_ROLLS as readonly unknown[]).includes(value)
const PRESET_ICONS = new Set<unknown>(EFFECT_PRESETS.map((p) => p.id))

const int = (value: unknown, min: number, max: number) => Math.min(Math.max(Math.round(Number(value) || 0), min), max)

/** Lê os alvos que vieram do servidor ou de um arquivo (as mesmas regras do servidor). */
export function readSkillTargeting(input: unknown, type?: string): SkillTargeting | null {
  if (type === 'PASSIVA' || !isRecord(input)) return null
  const roll = isTargetRoll(input.roll) ? input.roll : 'NENHUM'
  const raw = input.effect
  const effect: EffectInput | null =
    isRecord(raw) && typeof raw.name === 'string' && raw.name.trim() !== ''
      ? {
          name: raw.name.trim().slice(0, EFFECT_LIMITS.name),
          kind: raw.kind === 'BUFF' ? 'BUFF' : 'DEBUFF',
          icon: PRESET_ICONS.has(raw.icon) ? (raw.icon as EffectIcon) : null,
          maxHp: int(raw.maxHp, -EFFECT_LIMITS.modifier, EFFECT_LIMITS.modifier),
          maxSpark: int(raw.maxSpark, -EFFECT_LIMITS.modifier, EFFECT_LIMITS.modifier),
          test: raw.test === 'VANTAGEM' || raw.test === 'DESVANTAGEM' ? raw.test : null,
          perTurn: int(raw.perTurn, -EFFECT_LIMITS.perTurn, EFFECT_LIMITS.perTurn),
          turns: typeof raw.turns === 'number' && Number.isFinite(raw.turns) ? int(raw.turns, 1, EFFECT_LIMITS.turns) : null,
          skipTurn: raw.skipTurn === true,
        }
      : null
  if (roll === 'NENHUM' && !effect) return null
  return { roll, effect }
}

/** Erro do editor de alvos, ou `null` se dá para salvar. O efeito tem as regras da aba Combate. */
export function targetingError(targeting: SkillTargeting | null): string | null {
  if (!targeting) return null
  if (targeting.effect) {
    const problem = effectError(effectFromForm(targeting.effect))
    if (problem) return problem
  }
  if (targeting.roll === 'NENHUM' && !targeting.effect) return 'Escolha o que acontece nos alvos: dano, cura ou um efeito'
  return null
}

/** Para enviar: a passiva não tem alvos; o efeito vai limpo (sem Centelha fora do RPG Maker). */
export function targetingPayload(targeting: SkillTargeting | null | undefined, type: string, hasSpark = true): SkillTargeting | null {
  if (!targeting || type === 'PASSIVA') return null
  const effect = targeting.effect ? effectPayload(effectFromForm(targeting.effect), hasSpark) : null
  if (targeting.roll === 'NENHUM' && !effect) return null
  return { roll: targeting.roll, effect }
}

/** O que a habilidade faz nos alvos, numa linha ("Dano nos alvos · Atordoado: Perde a vez · 1 turno"). */
export function targetingSummary(targeting: SkillTargeting): string {
  const parts: string[] = []
  if (targeting.roll === 'DANO') parts.push('Dano nos alvos')
  if (targeting.roll === 'CURA') parts.push('Cura nos alvos')
  if (targeting.effect) {
    const details = effectSummary(targeting.effect)
    parts.push(details ? `${targeting.effect.name}: ${details}` : targeting.effect.name)
  }
  return parts.join(' · ')
}

/**
 * Modo de mirar na mesa: tocar numa peça a escolhe ou tira da lista. Peças mortas não entram;
 * a lista não passa do máximo.
 */
export function toggleTarget(selected: readonly number[], tokenId: number): number[] {
  if (selected.includes(tokenId)) return selected.filter((id) => id !== tokenId)
  if (selected.length >= SKILL_TARGETS_MAX) return [...selected]
  return [...selected, tokenId]
}

/** "1 peça escolhida" / "3 peças escolhidas". */
export function targetsCountLabel(count: number): string {
  if (count === 0) return 'Nenhuma peça escolhida'
  return count === 1 ? '1 peça escolhida' : `${count} peças escolhidas`
}
