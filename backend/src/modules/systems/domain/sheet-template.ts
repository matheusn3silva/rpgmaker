/**
 * Ficha própria de um sistema de RPG: o sistema define os campos (`SheetField[]`)
 * e cada ficha guarda os valores (`SheetValues`, em `Character.systemSheet`).
 *
 * Os campos somam-se à ficha base do RPG Maker (que continua igual para todos):
 *  - ATRIBUTO e PERICIA: número que, na mesa, rola o teste pela regra do sistema;
 *  - RECURSO: atual/máximo (ex.: Sanidade), com − e + na mesa;
 *  - NUMERO: número só para consulta (ex.: Defesa);
 *  - TEXTO: texto curto (ex.: Antecedente).
 * Espelhada em frontend/src/domain/system-sheet.ts.
 */

export const SHEET_FIELD_TYPES = ['ATRIBUTO', 'PERICIA', 'RECURSO', 'NUMERO', 'TEXTO'] as const
export type SheetFieldType = (typeof SHEET_FIELD_TYPES)[number]

export interface SheetField {
  /** Identificador estável: renomear o campo não perde os valores das fichas. */
  id: string
  label: string
  type: SheetFieldType
  /**
   * Só em PERICIA: id do ATRIBUTO da mesma ficha em que a perícia se apoia. As regras
   * `D20_MODIFICADOR` e `D20_DADOS_ATRIBUTO` usam o valor dele no teste.
   */
  attribute?: string
}

export interface ResourceValue {
  current: number
  max: number
}

export type SheetValue = number | string | ResourceValue
export type SheetValues = Record<string, SheetValue>

export const SHEET_LIMITS = {
  fields: 60,
  label: 40,
  text: 500,
  /** Números da ficha ficam entre −9.999 e 9.999 (recursos, de 0 a 9.999). */
  number: 9999,
} as const

const ID_PATTERN = /^[a-z0-9_-]{1,20}$/

/** Campos que rolam teste na mesa. */
export function isRollable(type: SheetFieldType): boolean {
  return type === 'ATRIBUTO' || type === 'PERICIA'
}

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

/**
 * Valida a lista de campos que o dono do sistema enviou. Nomes são obrigatórios;
 * ids inválidos ou repetidos são trocados por novos (`c1`, `c2`…), sem reaproveitar
 * um id que já está em uso na lista.
 */
export function normalizeSheetFields(input: { id?: string | null; label: string; type: string; attribute?: string | null }[]): Result<SheetField[]> {
  if (input.length > SHEET_LIMITS.fields) return { ok: false, error: `A ficha pode ter até ${SHEET_LIMITS.fields} campos` }
  const taken = new Set(input.map((f) => f.id).filter((id): id is string => typeof id === 'string' && ID_PATTERN.test(id)))
  const used = new Set<string>()
  let next = 1
  const fields: SheetField[] = []
  for (const raw of input) {
    const label = raw.label.trim()
    if (!label) return { ok: false, error: 'Dê um nome para cada campo da ficha' }
    if (label.length > SHEET_LIMITS.label) return { ok: false, error: `Nomes de campo com até ${SHEET_LIMITS.label} caracteres` }
    if (!(SHEET_FIELD_TYPES as readonly string[]).includes(raw.type)) return { ok: false, error: 'Tipo de campo inválido' }
    let id = raw.id ?? ''
    if (!ID_PATTERN.test(id) || used.has(id)) {
      while (taken.has(`c${next}`) || used.has(`c${next}`)) next++
      id = `c${next}`
    }
    used.add(id)
    fields.push({ id, label, type: raw.type as SheetFieldType })
  }
  // Atributo da perícia: só um ATRIBUTO da lista (pelo id enviado, que pode ter sido trocado)
  input.forEach((raw, i) => {
    const field = fields[i]!
    if (field.type !== 'PERICIA' || !raw.attribute) return
    const target = input.findIndex((other) => other.id === raw.attribute)
    if (target >= 0 && fields[target]!.type === 'ATRIBUTO') field.attribute = fields[target]!.id
  })
  return { ok: true, value: fields }
}

/** Lê os campos guardados no banco (JSON), ignorando o que estiver fora do formato. */
export function readSheetFields(json: unknown): SheetField[] {
  if (!Array.isArray(json)) return []
  const fields = json.filter(
    (f): f is SheetField =>
      !!f &&
      typeof f === 'object' &&
      typeof (f as SheetField).id === 'string' &&
      typeof (f as SheetField).label === 'string' &&
      (SHEET_FIELD_TYPES as readonly string[]).includes((f as SheetField).type),
  )
  const attributes = new Set(fields.filter((f) => f.type === 'ATRIBUTO').map((f) => f.id))
  return fields.map(({ id, label, type, attribute }) => ({
    id,
    label,
    type,
    ...(type === 'PERICIA' && typeof attribute === 'string' && attributes.has(attribute) ? { attribute } : {}),
  }))
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.trunc(n)))
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Recurso guardado (ou enviado) no formato certo; o atual fica entre 0 e o máximo. */
export function readResource(value: unknown): ResourceValue | null {
  if (!value || typeof value !== 'object') return null
  const { current, max } = value as Partial<ResourceValue>
  if (!isNumber(max)) return null
  const top = clamp(max, 0, SHEET_LIMITS.number)
  return { max: top, current: isNumber(current) ? clamp(current, 0, top) : top }
}

/**
 * Valores que a ficha guarda, conferidos contra os campos do sistema: campos que o
 * sistema não tem são descartados; números são limitados à faixa; valores vazios
 * saem (a ficha mostra 0 ou em branco). Tipo errado ou texto longo demais = erro.
 */
export function normalizeSheetValues(fields: SheetField[], input: Record<string, unknown>): Result<SheetValues> {
  const values: SheetValues = {}
  for (const field of fields) {
    const raw = input[field.id]
    if (raw === undefined || raw === null || raw === '') continue
    if (field.type === 'TEXTO') {
      if (typeof raw !== 'string') return { ok: false, error: `${field.label}: digite um texto` }
      const text = raw.trim()
      if (text.length > SHEET_LIMITS.text) return { ok: false, error: `${field.label}: até ${SHEET_LIMITS.text} caracteres` }
      if (text) values[field.id] = text
    } else if (field.type === 'RECURSO') {
      const resource = readResource(raw)
      if (!resource) return { ok: false, error: `${field.label}: informe o valor máximo` }
      values[field.id] = resource
    } else {
      if (!isNumber(raw)) return { ok: false, error: `${field.label}: digite um número` }
      values[field.id] = clamp(raw, -SHEET_LIMITS.number, SHEET_LIMITS.number)
    }
  }
  return { ok: true, value: values }
}

/** Valores guardados no banco, só dos campos que o sistema tem hoje (os de campos removidos não saem). */
export function readSheetValues(fields: SheetField[], json: unknown): SheetValues {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return {}
  const stored = json as Record<string, unknown>
  const values: SheetValues = {}
  for (const field of fields) {
    const raw = stored[field.id]
    if (field.type === 'TEXTO') {
      if (typeof raw === 'string' && raw) values[field.id] = raw
    } else if (field.type === 'RECURSO') {
      const resource = readResource(raw)
      if (resource) values[field.id] = resource
    } else if (isNumber(raw)) {
      values[field.id] = raw
    }
  }
  return values
}

/** Valor numérico de um campo (para o teste na mesa); sem valor = 0. */
export function numericValue(values: SheetValues, fieldId: string): number {
  const v = values[fieldId]
  return typeof v === 'number' ? v : 0
}
