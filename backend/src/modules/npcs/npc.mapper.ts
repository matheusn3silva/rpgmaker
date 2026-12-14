import type { Prisma } from '@prisma/client'
import { readSheetFields, readSheetValues } from '../systems/domain/sheet-template'
import { OFFICIAL_SYSTEM_KEY } from '../systems/domain/system-policy'
import { npcSheetOf } from './domain/npc-sheet'

export const NPC_INCLUDE = {
  _count: { select: { tokens: true } },
  world: { select: { id: true, name: true } },
  system: { select: { id: true, key: true, name: true, npcFields: true } },
} satisfies Prisma.NpcInclude

type NpcRow = Prisma.NpcGetPayload<{ include: typeof NPC_INCLUDE }>

/**
 * NPC como o dono (o Mestre) recebe: os dados, a ficha de NPC e quantas peças dele há nas mesas.
 * No RPG Maker vale a ficha do PDF; nos outros sistemas, a ficha de NPC do sistema (`systemSheet`).
 */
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
    /** Vilão, Aliado ou Neutro. */
    category: row.category,
    /** Mundo do NPC (opcional). */
    world: row.world,
    /** Sistema do NPC (`official` = o RPG Maker, com a ficha de NPC do PDF). */
    system: { id: row.system.id, key: row.system.key, name: row.system.name, official: row.system.key === OFFICIAL_SYSTEM_KEY },
    /** Valores da ficha de NPC do sistema (só os campos que ele tem hoje). */
    systemSheet: readSheetValues(readSheetFields(row.system.npcFields), row.systemSheet),
    ...npcSheetOf(row.sheet),
    /** Peças deste NPC nas mesas agora. */
    onBoard: row._count.tokens,
  }
}
