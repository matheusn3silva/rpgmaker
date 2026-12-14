/**
 * Ficha própria de um sistema de RPG: o sistema define os campos (`SheetField[]`)
 * e cada ficha guarda os valores (`SheetValues`, em `Character.systemSheet`).
 *
 * Os campos somam-se à ficha base do RPG Maker (que continua igual para todos):
 *  - ATRIBUTO e PERICIA: número que, na mesa, rola o teste pela regra do sistema;
 *  - RECURSO: atual/máximo (ex.: Sanidade), com − e + na mesa;
 *  - NUMERO: número só para consulta (ex.: Defesa);
 *  - TEXTO: texto curto (ex.: Antecedente);
 *  - MARCADOR: sim ou não (ex.: Inspiração, uma condição), marcado na mesa;
 *  - ESCOLHA: uma opção de uma lista que o dono escreve (ex.: Alinhamento);
 *  - MARCAS: N bolinhas (ex.: testes contra a morte, exaustão), marcadas na mesa;
 *  - SECAO: não guarda valor; é o título que separa a ficha em partes (os campos abaixo
 *    dele ficam na seção). Sem seções, a ficha agrupa os campos pelo tipo;
 *  - CALCULADO e ROLAGEM: não guardam valor; têm uma fórmula com outros campos
 *    (`sheet-formula.ts`): o Calculado mostra a conta, a Rolagem rola os dados na mesa.
 * Espelhada em frontend/src/domain/system-sheet.ts.
 */

export const SHEET_FIELD_TYPES = [
  'ATRIBUTO',
  'PERICIA',
  'RECURSO',
  'NUMERO',
  'TEXTO',
  'MARCADOR',
  'ESCOLHA',
  'MARCAS',
  'SECAO',
  'CALCULADO',
  'ROLAGEM',
] as const
export type SheetFieldType = (typeof SHEET_FIELD_TYPES)[number]

/** Campos com fórmula (`SheetField.formula`). */
export const FORMULA_TYPES: readonly SheetFieldType[] = ['CALCULADO', 'ROLAGEM']

/** Campos que a ficha não guarda: a Seção e os de fórmula (o valor sai na hora). */
export const hasStoredValue = (type: SheetFieldType) => type !== 'SECAO' && !FORMULA_TYPES.includes(type)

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
  /** Só em ESCOLHA: as opções, na ordem do dono. */
  options?: string[]
  /** Só em MARCAS: quantas bolinhas. */
  marks?: number
  /** Só em CALCULADO e ROLAGEM: a fórmula, com os campos entre chaves (`({FOR} - 10) / 2`, `1d20 + {FOR}`). */
  formula?: string
}

export interface ResourceValue {
  current: number
  max: number
}

/** MARCADOR guarda `true`/`false`; ESCOLHA, o texto da opção; MARCAS, quantas estão marcadas. */
export type SheetValue = number | string | boolean | ResourceValue
export type SheetValues = Record<string, SheetValue>

export const SHEET_LIMITS = {
  fields: 60,
  label: 40,
  text: 500,
  /** Números da ficha ficam entre −9.999 e 9.999 (recursos, de 0 a 9.999). */
  number: 9999,
  /** Escolha: opções por campo e tamanho de cada uma. */
  options: 20,
  option: 40,
  /** Marcas: de 1 a 10 bolinhas (padrão 3). */
  marks: 10,
  /** Fórmula de um Calculado ou de uma Rolagem. */
  formula: 100,
} as const

export const DEFAULT_MARKS = 3

/** Campos que a mesa muda com toques (dono ou Mestre): o atual do Recurso, as Marcas e o Marcador. */
export const TABLE_EDITABLE_TYPES: readonly SheetFieldType[] = ['RECURSO', 'MARCAS', 'MARCADOR']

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
export function normalizeSheetFields(
  input: { id?: string | null; label: string; type: string; attribute?: string | null; options?: unknown; marks?: unknown; formula?: unknown }[],
): Result<SheetField[]> {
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
    const field: SheetField = { id, label, type: raw.type as SheetFieldType }
    if (field.type === 'ESCOLHA') {
      const options = normalizeOptions(raw.options)
      if (!options.ok) return { ok: false, error: `${label}: ${options.error}` }
      field.options = options.value
    }
    if (field.type === 'MARCAS') {
      const marks = raw.marks ?? DEFAULT_MARKS
      if (!Number.isInteger(marks) || (marks as number) < 1 || (marks as number) > SHEET_LIMITS.marks) {
        return { ok: false, error: `${label}: de 1 a ${SHEET_LIMITS.marks} marcas` }
      }
      field.marks = marks as number
    }
    if (FORMULA_TYPES.includes(field.type)) {
      const formula = normalizeFormula(raw.formula)
      if (!formula.ok) return { ok: false, error: `${label}: ${formula.error}` }
      field.formula = formula.value
    }
    fields.push(field)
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

/** Fórmula de um Calculado ou de uma Rolagem como vai ser guardada (espaços simples); a conta em si é conferida em `sheet-formula.ts`. */
function normalizeFormula(input: unknown): Result<string> {
  const formula = typeof input === 'string' ? input.trim().replace(/\s+/g, ' ') : ''
  if (!formula) return { ok: false, error: 'escreva a fórmula' }
  if (formula.length > SHEET_LIMITS.formula) return { ok: false, error: `fórmula com até ${SHEET_LIMITS.formula} caracteres` }
  return { ok: true, value: formula }
}

/** Opções de uma Escolha: sem espaços nas pontas, sem vazias nem repetidas; pelo menos uma. */
function normalizeOptions(input: unknown): Result<string[]> {
  if (!Array.isArray(input) || input.some((o) => typeof o !== 'string')) return { ok: false, error: 'escreva as opções da escolha' }
  const options = [...new Set((input as string[]).map((o) => o.trim()).filter(Boolean))]
  if (!options.length) return { ok: false, error: 'escreva as opções da escolha' }
  if (options.length > SHEET_LIMITS.options) return { ok: false, error: `até ${SHEET_LIMITS.options} opções` }
  if (options.some((o) => o.length > SHEET_LIMITS.option)) return { ok: false, error: `opções com até ${SHEET_LIMITS.option} caracteres` }
  return { ok: true, value: options }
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
  return fields.map(({ id, label, type, attribute, options, marks, formula }) => ({
    id,
    label,
    type,
    ...(type === 'PERICIA' && typeof attribute === 'string' && attributes.has(attribute) ? { attribute } : {}),
    ...(type === 'ESCOLHA' ? { options: Array.isArray(options) ? options.filter((o): o is string => typeof o === 'string') : [] } : {}),
    ...(type === 'MARCAS' ? { marks: Number.isInteger(marks) ? clamp(marks!, 1, SHEET_LIMITS.marks) : DEFAULT_MARKS } : {}),
    ...(FORMULA_TYPES.includes(type) ? { formula: typeof formula === 'string' ? formula : '' } : {}),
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
    if (raw === undefined || raw === null || raw === '' || !hasStoredValue(field.type)) continue
    if (field.type === 'TEXTO') {
      if (typeof raw !== 'string') return { ok: false, error: `${field.label}: digite um texto` }
      const text = raw.trim()
      if (text.length > SHEET_LIMITS.text) return { ok: false, error: `${field.label}: até ${SHEET_LIMITS.text} caracteres` }
      if (text) values[field.id] = text
    } else if (field.type === 'RECURSO') {
      const resource = readResource(raw)
      if (!resource) return { ok: false, error: `${field.label}: informe o valor máximo` }
      values[field.id] = resource
    } else if (field.type === 'MARCADOR') {
      if (typeof raw !== 'boolean') return { ok: false, error: `${field.label}: marque ou desmarque` }
      if (raw) values[field.id] = true
    } else if (field.type === 'ESCOLHA') {
      const choice = typeof raw === 'string' ? raw.trim() : null
      if (choice === null || (choice && !field.options?.includes(choice))) return { ok: false, error: `${field.label}: escolha uma das opções` }
      if (choice) values[field.id] = choice
    } else if (field.type === 'MARCAS') {
      if (!isNumber(raw)) return { ok: false, error: `${field.label}: digite um número` }
      const marked = clamp(raw, 0, field.marks ?? DEFAULT_MARKS)
      if (marked) values[field.id] = marked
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
    if (!hasStoredValue(field.type)) continue
    if (field.type === 'TEXTO') {
      if (typeof raw === 'string' && raw) values[field.id] = raw
    } else if (field.type === 'RECURSO') {
      const resource = readResource(raw)
      if (resource) values[field.id] = resource
    } else if (field.type === 'MARCADOR') {
      if (typeof raw === 'boolean') values[field.id] = raw
    } else if (field.type === 'ESCOLHA') {
      // Opção que o dono tirou da lista some da ficha
      if (typeof raw === 'string' && field.options?.includes(raw)) values[field.id] = raw
    } else if (field.type === 'MARCAS') {
      if (isNumber(raw)) values[field.id] = clamp(raw, 0, field.marks ?? DEFAULT_MARKS)
    } else if (isNumber(raw)) {
      values[field.id] = raw
    }
  }
  return values
}

/**
 * Valor novo de um campo que a mesa muda com toques (`TABLE_EDITABLE_TYPES`): o atual do
 * Recurso (entre 0 e o máximo), quantas Marcas (entre 0 e o total) ou o Marcador (`current` > 0
 * = marcado). `null` = o campo não muda na mesa.
 */
export function tableFieldValue(field: SheetField, values: SheetValues, current: number): SheetValue | null {
  if (field.type === 'RECURSO') {
    const resource = readResource(values[field.id] ?? { max: 0 })
    return readResource({ max: resource?.max ?? 0, current })!
  }
  if (field.type === 'MARCAS') return clamp(current, 0, field.marks ?? DEFAULT_MARKS)
  if (field.type === 'MARCADOR') return current > 0
  return null
}

/** Valor numérico de um campo (para o teste na mesa); sem valor = 0. */
export function numericValue(values: SheetValues, fieldId: string): number {
  const v = values[fieldId]
  return typeof v === 'number' ? v : 0
}
