/**
 * Ficha própria de um sistema de RPG (pura, sem Vue). O sistema define os campos e
 * cada ficha guarda os valores; eles se somam à ficha base do RPG Maker.
 * Espelho de backend/src/modules/systems/domain/sheet-template.ts (o servidor confere de verdade).
 */
import type { ResourceValue, SavedSheetField, SheetField, SheetFieldType, SheetValue, SheetValues } from '@/types/system.types'

/** Iguais ao servidor. */
export const SHEET_LIMITS = { fields: 60, label: 40, text: 500, number: 9999 } as const

export interface SheetFieldTypeInfo {
  type: SheetFieldType
  /** Nome no singular (seleção do tipo). */
  label: string
  /** Título do grupo na ficha. */
  group: string
  hint: string
}

/** Ordem em que os grupos aparecem na ficha. */
export const SHEET_FIELD_TYPES: SheetFieldTypeInfo[] = [
  { type: 'ATRIBUTO', label: 'Atributo', group: 'Atributos', hint: 'Número; na mesa, tocar rola o teste do sistema.' },
  { type: 'PERICIA', label: 'Perícia', group: 'Perícias', hint: 'Número; na mesa, tocar rola o teste do sistema.' },
  { type: 'RECURSO', label: 'Recurso', group: 'Recursos', hint: 'Atual e máximo (ex.: Sanidade); na mesa, − e +.' },
  { type: 'NUMERO', label: 'Número', group: 'Números', hint: 'Só para consulta (ex.: Defesa).' },
  { type: 'TEXTO', label: 'Texto', group: 'Anotações', hint: 'Texto curto (ex.: Antecedente).' },
]

export function sheetFieldTypeInfo(type: SheetFieldType): SheetFieldTypeInfo {
  return SHEET_FIELD_TYPES.find((t) => t.type === type) ?? SHEET_FIELD_TYPES[3]!
}

/** Atributos e perícias rolam teste na mesa. */
export function isRollable(type: SheetFieldType): boolean {
  return type === 'ATRIBUTO' || type === 'PERICIA'
}

/** Validação local dos campos do sistema (mensagens iguais às do servidor). */
export function sheetFieldsError(fields: SheetField[]): string | null {
  if (fields.length > SHEET_LIMITS.fields) return `A ficha pode ter até ${SHEET_LIMITS.fields} campos`
  for (const field of fields) {
    const label = field.label.trim()
    if (!label) return 'Dê um nome para cada campo da ficha'
    if (label.length > SHEET_LIMITS.label) return `Nomes de campo com até ${SHEET_LIMITS.label} caracteres`
  }
  return null
}

/** Troca de posição com o vizinho (−1 = sobe, +1 = desce); fora da lista não faz nada. */
export function moveField<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction
  if (target < 0 || target >= list.length) return list
  const copy = [...list]
  ;[copy[index], copy[target]] = [copy[target]!, copy[index]!]
  return copy
}

export interface SheetGroup {
  info: SheetFieldTypeInfo
  fields: SavedSheetField[]
}

/** Campos agrupados por tipo, na ordem de `SHEET_FIELD_TYPES` (grupos vazios saem). */
export function groupSheetFields(fields: SavedSheetField[]): SheetGroup[] {
  return SHEET_FIELD_TYPES.map((info) => ({ info, fields: fields.filter((f) => f.type === info.type) })).filter((g) => g.fields.length)
}

export function isResource(value: SheetValue | undefined): value is ResourceValue {
  return !!value && typeof value === 'object' && typeof value.max === 'number'
}

/** Valor numérico (atributo, perícia, número); vazio = 0. */
export function numberValue(values: SheetValues, id: string): number {
  const v = values[id]
  return typeof v === 'number' ? v : 0
}

export function textValue(values: SheetValues, id: string): string {
  const v = values[id]
  return typeof v === 'string' ? v : ''
}

/** Recurso com o atual entre 0 e o máximo (sem valor = 0/0). */
export function resourceValue(values: SheetValues, id: string): ResourceValue {
  const v = values[id]
  if (!isResource(v)) return { current: 0, max: 0 }
  const max = Math.max(0, Math.trunc(v.max))
  return { max, current: Math.min(max, Math.max(0, Math.trunc(v.current ?? max))) }
}

/** O que mostrar na ficha para um campo ("—" quando está vazio). */
export function displayValue(field: SavedSheetField, values: SheetValues): string {
  if (field.type === 'TEXTO') return textValue(values, field.id) || '—'
  if (field.type === 'RECURSO') {
    const r = resourceValue(values, field.id)
    return `${r.current}/${r.max}`
  }
  return String(numberValue(values, field.id))
}

/**
 * Payload dos valores para salvar a ficha: só campos do sistema; números limitados
 * à faixa; texto sem espaços nas pontas; vazio sai. Mudar o máximo de um recurso
 * mantém o atual (limitado ao novo máximo).
 */
export function sheetValuesPayload(fields: SavedSheetField[], values: SheetValues): SheetValues {
  const out: SheetValues = {}
  const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.trunc(n)))
  for (const field of fields) {
    const v = values[field.id]
    if (v === undefined || v === '') continue
    if (field.type === 'TEXTO') {
      const text = typeof v === 'string' ? v.trim() : ''
      if (text) out[field.id] = text
    } else if (field.type === 'RECURSO') {
      if (!isResource(v)) continue
      const max = clamp(v.max, 0, SHEET_LIMITS.number)
      out[field.id] = { max, current: clamp(Number.isFinite(v.current) ? v.current : max, 0, max) }
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      out[field.id] = clamp(v, -SHEET_LIMITS.number, SHEET_LIMITS.number)
    }
  }
  return out
}
