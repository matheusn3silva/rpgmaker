import type { TableWorld } from '@/types/world.types'
/** Tipo de ficha do bestiário (fichas do sistema RPG Maker). */
export type CreatureKind = 'MONSTRO' | 'MINI_CHEFE' | 'CHEFE'

/** Ataque de criatura ou de NPC (fichas dos PDFs de 2026-12-24). */
export interface CombatAttack {
  name: string
  /** Acerto próprio (`null` = usa o Valor de Acerto da ficha). */
  hit: number | null
  /** Texto livre; se for uma fórmula (`1d8+2`), dá para rolar na mesa. */
  damage: string
  effect: string
}

/**
 * Habilidade de Pulso (Mini-chefe, Chefão e NPC Importante): custa Pulsos e pode ter o
 * aprimoramento com Pulso de Brasa (não é uma habilidade separada).
 */
export interface PulseAbility {
  name: string
  /** Acerto, só se a habilidade ataca alguém. */
  hit: number | null
  effect: string
  /** Pulsos por uso (no Mini-chefe, sempre 1). */
  cost: number
  /** Aprimoramento com Pulso de Brasa: custo (0 = não tem) e efeito. */
  upgradeCost: number
  upgrade: string
}

export type CreatureAttack = CombatAttack
export type CreatureAbility = PulseAbility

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
  /** Defesa Física e Sobrenatural: a cada 3 pontos, 1 de dano a menos daquele tipo. */
  physicalDefense: number | null
  supernaturalDefense: number | null
  movement: number | null
  /** Valor de Acerto: o padrão dos ataques e habilidades que rolam para acertar. */
  hitValue: number | null
  pulses: number
  emberPulses: number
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
  /** Notas do Mestre (Markdown; só o Chefão tem). */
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
