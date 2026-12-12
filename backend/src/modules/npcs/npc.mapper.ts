import type { Prisma } from '@prisma/client'
import { npcSheetOf } from './domain/npc-sheet'

export const NPC_INCLUDE = { _count: { select: { tokens: true } }, world: { select: { id: true, name: true } } } satisfies Prisma.NpcInclude

type NpcRow = Prisma.NpcGetPayload<{ include: typeof NPC_INCLUDE }>

/** NPC como o dono (o Mestre) recebe: os dados, a ficha de NPC e quantas peças dele há nas mesas. */
export function toNpc(row: NpcRow) {
  return {
    id: row.id,
    name: row.name,
    occupation: row.occupation,
    personality: row.personality,
    imageUrl: row.imageUrl,
    /** Vida e Movimento digitados; DES = teste de iniciativa. */
    maxHp: row.maxHp,
    movement: row.movement,
    dexterity: row.dexterity,
    /** Mundo do NPC (opcional). */
    world: row.world,
    ...npcSheetOf(row.sheet),
    /** Peças deste NPC nas mesas agora. */
    onBoard: row._count.tokens,
  }
}
