import type { Archetype } from '@/domain/labels'

export type TableRole = 'MESTRE' | 'JOGADOR'

/** Personagem de uma peça (o essencial para o retrato). */
export interface TableCharacter {
  id: number
  name: string
  level: number
  photoUrl: string | null
  class: { name: string; archetype: Archetype }
}

/** Item de `GET /tables`. */
export interface TableSummary {
  id: number
  name: string
  ruleset: string
  role: TableRole
  memberCount: number
}

export interface TableMember {
  userId: number
  name: string
  role: TableRole
  isMe: boolean
}

/**
 * Peça no tabuleiro (posição em casas; a grade é infinita, pode ser negativa).
 * Personagem: Vida/Centelha máximas vêm da ficha. Criatura (`character: null`):
 * nome e Vida da própria peça, sem Centelha.
 */
export interface BoardToken {
  id: number
  x: number
  y: number
  /** Quem controla a peça (dono do personagem ou o Mestre que criou a criatura). */
  ownerId: number
  name: string
  hp: number
  maxHp: number
  spark: number | null
  maxSpark: number | null
  character: TableCharacter | null
}

export type DrawingShape = 'free' | 'line' | 'rect' | 'circle'

/** Desenho no tabuleiro. Pontos em casas: [x0, y0, x1, y1, ...]. */
export interface BoardDrawing {
  id: number
  shape: DrawingShape
  color: string
  /** Espessura do traço, em casas. */
  width: number
  points: number[]
  authorId: number
}

export interface Board {
  tokens: BoardToken[]
  drawings: BoardDrawing[]
}

/** `GET /tables/:id`. `inviteCode` só vem para o Mestre. */
export interface TableDetail {
  id: number
  name: string
  ruleset: string
  inviteCode: string | null
  myRole: TableRole
  members: TableMember[]
  board: Board
}

export interface TableInput {
  name: string
  ruleset?: string
}

/** Colocar peça: um personagem seu, ou (Mestre) uma criatura. */
export type PlaceTokenInput = { x: number; y: number } & ({ characterId: number } | { name: string; maxHp?: number })

export interface TokenUpdateInput {
  x?: number
  y?: number
  hp?: number
  spark?: number
}

export type DrawingInput = Omit<BoardDrawing, 'id' | 'authorId'>
