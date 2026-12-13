import type { RpgSystem } from '@prisma/client'
import { readQuickRolls, SystemPolicy } from './domain/system-policy'
import { readSheetFields } from './domain/sheet-template'
import { readBaseParts, readInitiativeField, readLifeField } from './domain/base-parts'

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
    /** Veio com o app (o oficial e os prontos): ninguém edita, todos usam e copiam. */
    builtIn: SystemPolicy.isBuiltIn(s),
    isMine,
    ownerName: s.owner?.name ?? null,
    /** Em quantas mesas o sistema está (só para o dono). */
    tableCount: isMine ? s._count.tables : null,
  }
}

export function toSystemDetail(s: SystemRow, userId: number) {
  const sheetFields = readSheetFields(s.sheetFields)
  const baseParts = readBaseParts(s.baseParts)
  return {
    ...toSystemSummary(s, userId),
    rules: s.rules,
    quickRolls: readQuickRolls(s.quickRolls),
    /** Campos próprios da ficha (vazio = só a ficha base do RPG Maker). */
    sheetFields,
    /** Partes da ficha base do RPG Maker que o sistema usa. */
    baseParts,
    /** Sem os Atributos: campo Recurso que é a Vida da peça na mesa. */
    lifeField: readLifeField(sheetFields, baseParts, s.lifeField),
    /** Atributo do sistema no teste de iniciativa (`null` = a DES, ou 1d20 sem os Atributos). */
    initiativeField: readInitiativeField(sheetFields, s.initiativeField),
    /** Ficha de NPC do sistema (no RPG Maker, vazia: os NPCs usam a ficha do PDF). */
    npcFields: readSheetFields(s.npcFields),
    canEdit: SystemPolicy.canEdit(s, userId),
    /** Escolher para uma mesa (o privado de outra pessoa só aparece por causa de uma mesa). */
    canUse: SystemPolicy.canUse(s, userId),
  }
}

export type SystemSummary = ReturnType<typeof toSystemSummary>
