/**
 * Bestiário: criaturas/NPCs que o Mestre salva para usar em qualquer mesa dele.
 * Regras puras (sem banco), usadas pelo service e pelos DTOs.
 */
export const CREATURE_LIMITS = {
  name: 50,
  notes: 5000,
  minHp: 1,
  maxHp: 9999,
  /** Criaturas por pessoa. */
  perUser: 200,
} as const

export const DEFAULT_CREATURE_MAX_HP = 10

export interface CreatureTemplate {
  id: number
  name: string
  maxHp: number
}

/**
 * Dados da peça que sai do bestiário. O nome e a Vida são COPIADOS (a peça não
 * muda se a criatura for editada depois) e podem ser trocados na hora
 * (ex.: "Lobo 2", um lobo mais ferido).
 */
export function tokenFromCreature(creature: CreatureTemplate, override: { name?: string; maxHp?: number } = {}) {
  const name = override.name?.trim() || creature.name
  return {
    name: name.slice(0, CREATURE_LIMITS.name),
    maxHp: override.maxHp ?? creature.maxHp,
    creatureId: creature.id,
  }
}
