/** Criatura do bestiário (só o dono recebe, com as anotações). */
export interface Creature {
  id: number
  name: string
  maxHp: number
  /** Markdown: ataques, defesa, comportamento. */
  notes: string
  imageUrl: string | null
  /** Peças desta criatura nas mesas agora. */
  onBoard: number
}

export interface CreatureInput {
  name: string
  maxHp: number
  notes: string
}
