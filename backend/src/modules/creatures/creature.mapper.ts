import type { Prisma } from '@prisma/client'
import type { CreatureAbility, CreatureAttack, CreatureEffect, CreatureSheet } from './domain/creature-sheet'

export const CREATURE_INCLUDE = { _count: { select: { tokens: true } }, world: { select: { id: true, name: true } } } satisfies Prisma.CreatureInclude

type CreatureRow = Prisma.CreatureGetPayload<{ include: typeof CREATURE_INCLUDE }>

/** A ficha guardada no banco (as listas ficam em JSON). */
export function sheetOf(row: Omit<CreatureRow, '_count' | 'world'>): CreatureSheet {
  return {
    kind: row.kind,
    description: row.description,
    storyRole: row.storyRole,
    defense: row.defense,
    movement: row.movement,
    pulses: row.pulses,
    emberPulses: row.emberPulses,
    spark: row.spark,
    embers: row.embers,
    attacks: (row.attacks ?? []) as unknown as CreatureAttack[],
    abilities: (row.abilities ?? []) as unknown as CreatureAbility[],
    effects: (row.effects ?? []) as unknown as CreatureEffect[],
  }
}

/** Criatura como o dono recebe (com a ficha e as notas). */
export function toCreature(row: CreatureRow) {
  return {
    id: row.id,
    name: row.name,
    maxHp: row.maxHp,
    /** DES (teste de iniciativa). */
    dexterity: row.dexterity,
    notes: row.notes,
    imageUrl: row.imageUrl,
    /** Mundo da criatura (opcional). */
    world: row.world,
    ...sheetOf(row),
    /** Peças desta criatura nas mesas agora. */
    onBoard: row._count.tokens,
  }
}
