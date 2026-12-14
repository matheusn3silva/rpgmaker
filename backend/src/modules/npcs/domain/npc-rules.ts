/**
 * NPCs do Mestre: regras puras (sem banco), usadas pelo service e pelos DTOs.
 * A ficha de NPC (segredos, conexões…) fica em `npc-sheet.ts`.
 */
export const NPC_ENTITY_LIMITS = {
  name: 50,
  occupation: 100,
  personality: 100,
  minHp: 1,
  maxHp: 9999,
  /** Movimento (casas por turno). */
  movement: 999,
  /** DES (teste de iniciativa). */
  dexterity: 999,
  /** NPCs por pessoa. */
  perUser: 300,
} as const

export const DEFAULT_NPC_MAX_HP = 10

/** DES de um NPC novo (a mesma dos atributos de um personagem novo). */
export const DEFAULT_NPC_DEXTERITY = 10

export interface NpcTemplate {
  id: number
  name: string
  maxHp: number
  dexterity: number
}

/**
 * Dados da peça que sai de um NPC. O nome, a Vida e a DES são COPIADOS (a peça não muda se
 * o NPC for editado depois); o nome pode ser trocado na hora ("Guarda 2").
 */
export function tokenFromNpc(npc: NpcTemplate, override: { name?: string } = {}) {
  const name = override.name?.trim() || npc.name
  return {
    name: name.slice(0, NPC_ENTITY_LIMITS.name),
    maxHp: npc.maxHp,
    dexterity: npc.dexterity,
    npcId: npc.id,
  }
}
