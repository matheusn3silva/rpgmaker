/**
 * Bestiário: criaturas que o Mestre salva para usar em qualquer mesa dele (os NPCs ficam em npcs/).
 * Regras puras (sem banco), usadas pelo service e pelos DTOs.
 */
export const CREATURE_LIMITS = {
  name: 50,
  notes: 5000,
  minHp: 1,
  maxHp: 9999,
  /** DES (teste de iniciativa). */
  dexterity: 999,
  /** Criaturas por pessoa. */
  perUser: 200,
} as const

export const DEFAULT_CREATURE_MAX_HP = 10

/** DES de uma criatura nova (a mesma dos atributos de um personagem novo). */
export const DEFAULT_CREATURE_DEXTERITY = 10

export interface CreatureTemplate {
  id: number
  name: string
  maxHp: number
  dexterity: number
}

/**
 * Dados da peça que sai do bestiário. O nome, a Vida e a DES são COPIADOS (a peça não
 * muda se a criatura for editada depois); o nome e a Vida podem ser trocados na hora
 * (ex.: "Lobo 2", um lobo mais ferido).
 */
export function tokenFromCreature(creature: CreatureTemplate, override: { name?: string; maxHp?: number } = {}) {
  const name = override.name?.trim() || creature.name
  return {
    name: name.slice(0, CREATURE_LIMITS.name),
    maxHp: override.maxHp ?? creature.maxHp,
    dexterity: creature.dexterity,
    creatureId: creature.id,
  }
}
