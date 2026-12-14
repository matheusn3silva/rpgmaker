/**
 * Ficha de NPC dos sistemas (decisão do autor em 2026-12-12): fora do RPG Maker, o dono do
 * sistema monta a ficha de NPC na tela do sistema (`RpgSystem.npcFields`, os mesmos tipos de
 * campo da ficha de personagem) e os valores ficam no NPC (`Npc.systemSheet`). O RPG Maker
 * continua com a ficha de NPC do PDF (`npc-sheet.ts`).
 */
import { isRollable, numericValue, readSheetFields, readSheetValues, type SheetField, type SheetValues } from '../../systems/domain/sheet-template'

/** Campos e valores da ficha de NPC do sistema, como o banco guarda. */
export interface NpcSystemSheet {
  fields: SheetField[]
  values: SheetValues
}

export function readNpcSystemSheet(npcFields: unknown, systemSheet: unknown): NpcSystemSheet {
  const fields = readSheetFields(npcFields)
  return { fields, values: readSheetValues(fields, systemSheet) }
}

/** Campo da ficha de NPC que rola teste (Atributo ou Perícia); `null` se não houver. */
export function npcRollableField(sheet: NpcSystemSheet, fieldId: string): SheetField | null {
  const field = sheet.fields.find((f) => f.id === fieldId)
  return field && isRollable(field.type) ? field : null
}

/**
 * Valor do atributo de iniciativa na ficha de NPC: só quando a ficha de NPC tem um Atributo
 * com o mesmo id e ele foi preenchido. `null` = vale a DES digitada no NPC.
 */
export function npcInitiativeValue(sheet: NpcSystemSheet, fieldId: string): number | null {
  const field = sheet.fields.find((f) => f.id === fieldId)
  if (!field || field.type !== 'ATRIBUTO' || typeof sheet.values[field.id] !== 'number') return null
  return numericValue(sheet.values, field.id)
}
