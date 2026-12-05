import type { RpgSystem } from '@prisma/client'
import { readQuickRolls, SystemPolicy } from './domain/system-policy'
import { readSheetFields } from './domain/sheet-template'

export type SystemRow = RpgSystem & { owner: { name: string } | null; _count: { tables: number } }

export const SYSTEM_INCLUDE = { owner: { select: { name: true } }, _count: { select: { tables: true } } } as const

/** Resumo para listas e para a escolha do sistema da mesa. */
export function toSystemSummary(s: SystemRow, userId: number) {
  const isMine = SystemPolicy.isOwner(s, userId)
  return {
    id: s.id,
    key: s.key,
    name: s.name,
    description: s.description,
    testRule: s.testRule,
    isPublic: s.isPublic,
    official: SystemPolicy.isOfficial(s),
    isMine,
    ownerName: s.owner?.name ?? null,
    /** Em quantas mesas o sistema está (só para o dono). */
    tableCount: isMine ? s._count.tables : null,
  }
}

export function toSystemDetail(s: SystemRow, userId: number) {
  return {
    ...toSystemSummary(s, userId),
    rules: s.rules,
    quickRolls: readQuickRolls(s.quickRolls),
    /** Campos próprios da ficha (vazio = só a ficha base do RPG Maker). */
    sheetFields: readSheetFields(s.sheetFields),
    canEdit: SystemPolicy.canEdit(s, userId),
    /** Escolher para uma mesa (o privado de outra pessoa só aparece por causa de uma mesa). */
    canUse: SystemPolicy.canUse(s, userId),
  }
}

export type SystemSummary = ReturnType<typeof toSystemSummary>
