import type { Prisma } from '@prisma/client'

export const CREATURE_INCLUDE = { _count: { select: { tokens: true } } } satisfies Prisma.CreatureInclude

type CreatureRow = Prisma.CreatureGetPayload<{ include: typeof CREATURE_INCLUDE }>

/** Criatura como o dono recebe (com as anotações). */
export function toCreature(row: CreatureRow) {
  return {
    id: row.id,
    name: row.name,
    maxHp: row.maxHp,
    notes: row.notes,
    imageUrl: row.imageUrl,
    /** Peças desta criatura nas mesas agora. */
    onBoard: row._count.tokens,
  }
}
