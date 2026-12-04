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
}

export interface TableInput {
  name: string
  description?: string
}
