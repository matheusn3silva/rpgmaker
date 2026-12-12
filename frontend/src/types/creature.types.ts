import type { TableWorld } from '@/types/world.types'
/** Tipo de ficha do bestiário (fichas do sistema RPG Maker). */
export type CreatureKind = 'MONSTRO' | 'MINI_CHEFE' | 'CHEFE'

/** Habilidade de criatura: de Pulso, de Pulso de Brasa ou com Centelha (só Chefão). */
export type AbilityKind = 'PULSO' | 'PULSO_BRASA' | 'CENTELHA'

export interface CreatureAttack {
  name: string
  /** Texto livre; se for uma fórmula (`1d8+2`), dá para rolar na mesa. */
  damage: string
  effect: string
}

export interface CreatureAbility {
  kind: AbilityKind
  name: string
  effect: string
  /** Só nas de Centelha. */
  cost?: number
  upgradeCost?: number
  upgrade?: string
}

/** Efeito especial (da referência do sistema), com o texto já ajustado (o "X" preenchido). */
export interface CreatureEffect {
  name: string
  text: string
}

/** A ficha (tudo menos nome, imagem e o que é só da lista). */
export interface CreatureSheet {
  kind: CreatureKind
  description: string
  storyRole: string
  defense: number | null
  movement: number | null
  pulses: number
  emberPulses: number
  spark: number | null
  embers: number | null
  attacks: CreatureAttack[]
  abilities: CreatureAbility[]
  effects: CreatureEffect[]
}

/** Criatura do bestiário (só o dono recebe, com a ficha e as notas). */
export interface Creature extends CreatureSheet {
  id: number
  name: string
  /** Vitalidade. */
  maxHp: number
  /** DES: o teste de iniciativa na mesa (padrão 10). */
  dexterity: number
  /** Notas do Mestre (Markdown). */
  notes: string
  imageUrl: string | null
  /** Mundo da criatura (só entra nas mesas desse mundo ou sem mundo). */
  world: TableWorld | null
  /** Peças desta criatura nas mesas agora. */
  onBoard: number
}

export interface CreatureInput extends CreatureSheet {
  name: string
  maxHp: number
  /** DES (teste de iniciativa). */
  dexterity: number
  notes: string
  /** Um mundo do Mestre; `null` = sem mundo (na edição, tira do mundo). */
  worldId?: number | null
}
