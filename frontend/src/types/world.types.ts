import type { TableRole } from './table.types'

/** Mundo: o cenário de uma ou mais campanhas, do Mestre que o criou. */
export interface WorldSummary {
  id: number
  name: string
  description: string
  isMine: boolean
  /** Quem criou (só quando não é você). */
  ownerName: string | null
  /** Quantas mesas do mundo você participa. */
  tableCount: number
  updatedAt: string
}

export interface WorldTable {
  id: number
  name: string
  role: TableRole
  system: { id: number; name: string }
  memberCount: number
}

export interface WorldDetail extends WorldSummary {
  /** Livro do mundo em Markdown. */
  lore: string
  canEdit: boolean
  /** Mesas do mundo de que você participa. */
  tables: WorldTable[]
}

export interface WorldInput {
  name: string
  description: string
  lore: string
}

/** O mundo de uma mesa (nome e id). */
export interface TableWorld {
  id: number
  name: string
}
