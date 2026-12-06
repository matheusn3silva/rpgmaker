import type { World } from '@prisma/client'
import { WorldPolicy } from './domain/world-policy'

export type WorldRow = World & { owner: { name: string }; _count: { tables: number } }

/** Dono e quantas mesas do mundo a pessoa vê (as dela). */
export const worldInclude = (userId: number) =>
  ({
    owner: { select: { name: true } },
    _count: { select: { tables: { where: { members: { some: { userId } } } } } },
  }) as const

export function toWorldSummary(w: WorldRow, userId: number) {
  const isMine = WorldPolicy.isOwner(w, userId)
  return {
    id: w.id,
    name: w.name,
    description: w.description,
    isMine,
    /** Quem criou (só quando não é você). */
    ownerName: isMine ? null : w.owner.name,
    tableCount: w._count.tables,
    updatedAt: w.updatedAt,
  }
}

export interface WorldTable {
  id: number
  name: string
  role: 'MESTRE' | 'JOGADOR'
  system: { id: number; name: string }
  memberCount: number
}

export function toWorldDetail(w: WorldRow, userId: number, tables: WorldTable[]) {
  return {
    ...toWorldSummary(w, userId),
    lore: w.lore,
    canEdit: WorldPolicy.canEdit(w, userId),
    /** Mesas do mundo de que você participa. */
    tables,
  }
}
