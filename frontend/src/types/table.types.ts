import type { Archetype } from '@/domain/labels'

export type TableRole = 'MESTRE' | 'JOGADOR'

/** Personagem como aparece na mesa (painel de membros e, depois, os tokens). */
export interface TableCharacter {
  id: number
  name: string
  level: number
  photoUrl: string | null
  class: { name: string; archetype: Archetype }
  status: { vitality: number; spark: number; embers: number } | null
}

/** Item de `GET /tables`. */
export interface TableSummary {
  id: number
  name: string
  description: string | null
  role: TableRole
  memberCount: number
  character: TableCharacter | null
}

export interface TableMember {
  userId: number
  name: string
  role: TableRole
  isMe: boolean
  character: TableCharacter | null
}

/** `GET /tables/:id`. `inviteCode` só vem para o Mestre. */
export interface TableDetail {
  id: number
  name: string
  description: string | null
  inviteCode: string | null
  myRole: TableRole
  members: TableMember[]
  board: Board
}

export interface TableInput {
  name: string
  description?: string
}

/** Peça no tabuleiro (posição em casas; 0,0 = canto superior esquerdo). */
export interface BoardToken {
  id: number
  x: number
  y: number
  /** Dono do personagem (usuário). */
  ownerId: number
  /** O usuário logado pode mover esta peça? (Mestre: todas; Jogador: a sua) */
  canMove: boolean
  character: TableCharacter
}

export interface Board {
  cols: number
  rows: number
  tokens: BoardToken[]
}

export interface TableUpdateInput extends TableInput {
  gridCols?: number
  gridRows?: number
}
