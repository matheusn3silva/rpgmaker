import type { Prisma } from '@prisma/client'
import { normalizeSheet, notesFor, type CreatureAbility, type CreatureAttack, type CreatureEffect, type CreatureSheet } from './domain/creature-sheet'

export const CREATURE_INCLUDE = { _count: { select: { tokens: true } }, world: { select: { id: true, name: true } } } satisfies Prisma.CreatureInclude

type CreatureRow = Prisma.CreatureGetPayload<{ include: typeof CREATURE_INCLUDE }>

/**
 * A ficha guardada no banco (as listas ficam em JSON), já no formato de hoje: as listas salvas
 * antes das fichas dos PDFs (2026-12-24) são lidas e convertidas (`normalizeSheet`).
 */
export function sheetOf(row: Omit<CreatureRow, '_count' | 'world'>): CreatureSheet {
  return normalizeSheet({
    kind: row.kind,
    description: row.description,
    storyRole: row.storyRole,
    physicalDefense: row.physicalDefense,
    supernaturalDefense: row.supernaturalDefense,
    movement: row.movement,
    hitValue: row.hitValue,
    pulses: row.pulses,
    emberPulses: row.emberPulses,
    attacks: (row.attacks ?? []) as unknown as CreatureAttack[],
    abilities: (row.abilities ?? []) as unknown as CreatureAbility[],
    effects: (row.effects ?? []) as unknown as CreatureEffect[],
  })
}

/** Criatura como o dono recebe (com a ficha e as notas). */
export function toCreature(row: CreatureRow) {
  return {
    id: row.id,
    name: row.name,
    maxHp: row.maxHp,
    /** DES (teste de iniciativa). */
    dexterity: row.dexterity,
    /** Notas do Mestre (só o Chefão tem). */
    notes: notesFor(row.kind, row.notes),
    imageUrl: row.imageUrl,
    /** Mundo da criatura (opcional). */
    world: row.world,
    ...sheetOf(row),
    /** Peças desta criatura nas mesas agora. */
    onBoard: row._count.tokens,
  }
}
