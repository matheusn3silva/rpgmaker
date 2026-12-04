import type { Archetype } from '@/domain/labels'
import type { CharacterAttributes, ProficiencyCategory } from './character.types'

/** Um termo da rolagem já rolado (dados ou número somado). */
export type RolledTerm =
  | { kind: 'dice'; sign: 1 | -1; count: number; sides: number; keep?: { mode: 'kh' | 'kl'; count: number }; rolls: number[]; kept: boolean[]; subtotal: number }
  | { kind: 'flat'; sign: 1 | -1; value: number; subtotal: number }

/** Resultado calculado no servidor. */
export interface RollResult {
  formula: string
  terms: RolledTerm[]
  total: number
}

/** Mensagem do chat: texto, ou rolagem (`roll`; o `text` é o nome da rolagem). */
export interface ChatMessage {
  id: number
  text: string
  roll: RollResult | null
  characterName: string | null
  authorId: number
  authorName: string
  createdAt: string
}

export type RollInput =
  | { formula: string; label?: string; tokenId?: number }
  | { tokenId: number; proficiencyId: number; sides: number }
  | { tokenId: number; macroId: number }

export interface SheetSkill {
  id: number
  name: string
  type: string
  description: string
  sparkCost: number
  upgradeDescription: string | null
  emberCost: number
  origin: 'class' | 'character'
}

export interface SheetMacro {
  id: number
  name: string
  formula: string
}

/** `GET /tables/:id/tokens/:tokenId/sheet`: ficha do personagem da peça. */
export interface TableSheet {
  tokenId: number
  characterId: number
  name: string
  level: number
  photoUrl: string | null
  className: string
  archetype: Archetype
  attributes: CharacterAttributes | null
  status: { embers: number; soul: number; initiative: number; movement: number } | null
  proficiencies: { id: number; name: string; category: ProficiencyCategory; value: number }[]
  skills: SheetSkill[]
  macros: SheetMacro[]
  inventory: string
}
