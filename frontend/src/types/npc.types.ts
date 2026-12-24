import type { CombatAttack, PulseAbility } from './creature.types'
import type { SheetValues } from './system.types'
import type { TableWorld } from './world.types'

export type NpcImportance = 'SECUNDARIO' | 'IMPORTANTE'
export type NpcRelation = 'DESCONHECIDA' | 'NEUTRO' | 'ALIADO' | 'DESCONFIADO' | 'HOSTIL'
/** Papel na história (só o Mestre vê): a cor do cartão na lista de NPCs. */
export type NpcCategory = 'VILAO' | 'ALIADO' | 'NEUTRO'

export type NpcAttack = CombatAttack
export type NpcAbility = PulseAbility

/** Ficha de NPC (fichas de NPC do RPG Maker: Secundário e Importante). Regras em domain/npc.ts. */
export interface NpcSheet {
  importance: NpcImportance
  location: string
  appearance: string
  motivation: string
  /** Secundário: 1 (o "Segredo"). Importante: até 5. */
  secrets: string[]
  relation: NpcRelation
  storyRole: string
  background: string
  connections: { name: string; nature: string }[]
  hooks: { character: string; hook: string }[]
  arc: string
  notes: string
  /** Combate opcional: Defesa Física e Sobrenatural, Valor de Acerto e ataques. */
  physicalDefense: number | null
  supernaturalDefense: number | null
  hitValue: number | null
  attacks: NpcAttack[]
  /** Só no Importante: Pulso (0 = não tem, 2 ou 3), Pulso de Brasa (0–2) e as Habilidades de Pulso. */
  pulses: number
  emberPulses: number
  abilities: NpcAbility[]
}

/** NPC do Mestre (`GET /npcs`): só o dono recebe, com a ficha. */
export interface Npc extends NpcSheet {
  id: number
  name: string
  occupation: string
  personality: string
  imageUrl: string | null
  /** Vida e Movimento digitados (`movement: null` = em branco). */
  maxHp: number
  movement: number | null
  /** DES: o teste de iniciativa na mesa (padrão 10). */
  dexterity: number
  /** Vilão, Aliado ou Neutro (padrão). */
  category: NpcCategory
  /** Mundo do NPC (só entra nas mesas desse mundo ou sem mundo). */
  world: TableWorld | null
  /** Sistema do NPC (`official` = o RPG Maker, com a ficha de NPC do PDF). A mesa só aceita NPCs do sistema dela. */
  system: NpcSystem
  /** Fora do RPG Maker: valores da ficha de NPC do sistema. */
  systemSheet: SheetValues
  /** Peças deste NPC nas mesas agora. */
  onBoard: number
}

/** O que o formulário envia (`POST /npcs`, `PATCH /npcs/:id`). */
export interface NpcInput extends NpcSheet {
  name: string
  occupation: string
  personality: string
  maxHp: number
  movement: number | null
  dexterity: number
  category: NpcCategory
  /** Mundo do NPC; `null` = sem mundo. */
  worldId: number | null
  /** Sistema do NPC; `null` = o RPG Maker (o padrão do servidor). */
  systemId: number | null
  /** Fora do RPG Maker: valores da ficha de NPC do sistema. */
  systemSheet: SheetValues
}

export interface NpcSystem {
  id: number
  key: string | null
  name: string
  official: boolean
}

/** O que vai para o servidor: sem sistema escolhido, o servidor usa o RPG Maker. */
export type NpcPayload = Omit<NpcInput, 'systemId' | 'systemSheet'> & { systemId?: number; systemSheet?: SheetValues }
