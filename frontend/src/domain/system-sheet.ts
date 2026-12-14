/**
 * Ficha própria de um sistema de RPG (pura, sem Vue). O sistema define os campos e
 * cada ficha guarda os valores; eles se somam à ficha base do RPG Maker.
 * Espelho de backend/src/modules/systems/domain/sheet-template.ts (o servidor confere de verdade).
 */
import type {
  BasePart,
  ListRow,
  ResourceValue,
  SavedSheetField,
  SheetColumn,
  SheetColumnType,
  SheetField,
  SheetFieldType,
  SheetValue,
  SheetValues,
} from '@/types/system.types'
import {
  FORMULA_LIMIT,
  formulaLengthError,
  formulasError,
  isFormulaType,
  resolveRoll,
  sheetNumbers,
  sheetRollFormula,
  type BaseAttributes,
  type FormulaScope,
} from './sheet-formula'

/** Iguais ao servidor. */
export const SHEET_LIMITS = {
  fields: 60,
  label: 40,
  text: 500,
  number: 9999,
  options: 20,
  option: 40,
  marks: 10,
  formula: FORMULA_LIMIT,
  columns: 6,
  column: 30,
  rows: 30,
  cell: 100,
} as const

/** Marcas de um campo novo (como os 3 testes contra a morte). */
export const DEFAULT_MARKS = 3

export interface SheetFieldTypeInfo {
  type: SheetFieldType
  /** Nome no singular (seleção do tipo). */
  label: string
  /** Título do grupo na ficha. */
  group: string
  hint: string
}

/** Ordem em que os grupos aparecem na ficha (sem seções). A Seção fica fora: não é um campo com valor. */
export const SHEET_FIELD_TYPES: SheetFieldTypeInfo[] = [
  { type: 'ATRIBUTO', label: 'Atributo', group: 'Atributos', hint: 'Número; na mesa, tocar rola o teste do sistema.' },
  { type: 'PERICIA', label: 'Perícia', group: 'Perícias', hint: 'Número; na mesa, tocar rola o teste do sistema.' },
  { type: 'RECURSO', label: 'Recurso', group: 'Recursos', hint: 'Atual e máximo (ex.: Sanidade, Mana); na mesa, − e +, e as habilidades podem gastá-lo.' },
  { type: 'MARCAS', label: 'Marcas', group: 'Marcas', hint: 'De 1 a 10 bolinhas (ex.: testes contra a morte, exaustão); na mesa, toque para marcar.' },
  { type: 'MARCADOR', label: 'Marcador', group: 'Marcadores', hint: 'Sim ou não (ex.: Inspiração, uma condição); na mesa, toque para marcar.' },
  { type: 'NUMERO', label: 'Número', group: 'Números', hint: 'Só para consulta (ex.: Defesa).' },
  {
    type: 'CALCULADO',
    label: 'Calculado',
    group: 'Calculados',
    hint: 'Uma conta com outros campos, entre chaves; ninguém digita, a ficha calcula (ex.: Modificador = ({FOR} - 10) / 2, Defesa = 10 + {AGI}). Arredonda para baixo.',
  },
  {
    type: 'ROLAGEM',
    label: 'Rolagem',
    group: 'Rolagens',
    hint: 'Dados com campos, entre chaves (ex.: Ataque = 1d20 + {FOR}); na mesa, tocar rola no chat.',
  },
  { type: 'ESCOLHA', label: 'Escolha', group: 'Escolhas', hint: 'Uma opção de uma lista que você escreve (ex.: Alinhamento, Raça).' },
  { type: 'TEXTO', label: 'Texto', group: 'Anotações', hint: 'Texto curto (ex.: Antecedente).' },
  {
    type: 'LISTA',
    label: 'Lista',
    group: 'Listas',
    hint: 'Linhas repetidas com as colunas que você cria (ex.: Armas: Nome, Dano, Alcance). Uma coluna Rolagem guarda os dados de cada linha; na mesa, tocar rola no chat.',
  },
]

/** Tipos das colunas de uma Lista. */
export const COLUMN_TYPES: { type: SheetColumnType; label: string }[] = [
  { type: 'TEXTO', label: 'Texto' },
  { type: 'NUMERO', label: 'Número' },
  { type: 'ROLAGEM', label: 'Rolagem' },
]

/** Id para uma coluna nova, criado no navegador (`k1`, `k2`…, como o servidor). */
export function newColumnId(columns: readonly SheetColumn[]): string {
  const taken = columns.map((c) => c.id)
  let n = 1
  while (taken.includes(`k${n}`)) n++
  return `k${n}`
}

/** A Seção: o título que separa a ficha em partes (ex.: Combate, Magias). */
export const SECTION_INFO: SheetFieldTypeInfo = {
  type: 'SECAO',
  label: 'Seção',
  group: 'Seções',
  hint: 'Título que separa a ficha em partes (ex.: Combate, Magias); os campos abaixo dela ficam na seção. Sem seções, a ficha agrupa os campos pelo tipo.',
}

export function sheetFieldTypeInfo(type: SheetFieldType): SheetFieldTypeInfo {
  if (type === 'SECAO') return SECTION_INFO
  return SHEET_FIELD_TYPES.find((t) => t.type === type) ?? SHEET_FIELD_TYPES.find((t) => t.type === 'NUMERO')!
}

export const isSection = (field: Pick<SheetField, 'type'>) => field.type === 'SECAO'

/** A ficha está dividida em seções (pelo menos uma)? */
export const usesSections = (fields: readonly Pick<SheetField, 'type'>[]) => fields.some(isSection)

/** Opções de uma Escolha como vão para o servidor: sem espaços nas pontas, sem vazias nem repetidas. */
export function cleanOptions(options: readonly string[] | undefined): string[] {
  return [...new Set((options ?? []).map((o) => o.trim()).filter(Boolean))]
}

/** Total de bolinhas das Marcas (entre 1 e 10; sem valor, 3). */
export function marksOf(field: Pick<SheetField, 'marks'>): number {
  const n = field.marks
  return Number.isInteger(n) ? Math.min(SHEET_LIMITS.marks, Math.max(1, n!)) : DEFAULT_MARKS
}

/** O que aparece junto do nome do campo na lista do sistema ("3 marcas", "Leal / Neutro / Caótico"). */
export function fieldDetail(field: SheetField): string | null {
  if (field.type === 'MARCAS') return `${marksOf(field)} marcas`
  if (field.type === 'ESCOLHA') return cleanOptions(field.options).join(' / ') || null
  if (isFormulaType(field.type)) return field.formula?.trim() || null
  if (field.type === 'LISTA') return (field.columns ?? []).map((c) => c.label.trim()).filter(Boolean).join(' / ') || null
  return null
}

/** Atributos e perícias rolam teste na mesa. */
export function isRollable(type: SheetFieldType): boolean {
  return type === 'ATRIBUTO' || type === 'PERICIA'
}

/**
 * Validação local dos campos do sistema (mensagens iguais às do servidor). `scope.baseAttributes`:
 * a ficha de personagem usa os Atributos da ficha base (as fórmulas podem usar {FOR}…).
 */
export function sheetFieldsError(fields: SheetField[], scope: FormulaScope = { baseAttributes: false }): string | null {
  if (fields.length > SHEET_LIMITS.fields) return `A ficha pode ter até ${SHEET_LIMITS.fields} campos`
  for (const field of fields) {
    const label = field.label.trim()
    if (!label) return 'Dê um nome para cada campo da ficha'
    if (label.length > SHEET_LIMITS.label) return `Nomes de campo com até ${SHEET_LIMITS.label} caracteres`
    if (field.type === 'ESCOLHA') {
      const options = cleanOptions(field.options)
      if (!options.length) return `${label}: escreva as opções da escolha`
      if (options.length > SHEET_LIMITS.options) return `${label}: até ${SHEET_LIMITS.options} opções`
      if (options.some((o) => o.length > SHEET_LIMITS.option)) return `${label}: opções com até ${SHEET_LIMITS.option} caracteres`
    }
    if (field.type === 'MARCAS' && field.marks !== undefined && (!Number.isInteger(field.marks) || field.marks < 1 || field.marks > SHEET_LIMITS.marks)) {
      return `${label}: de 1 a ${SHEET_LIMITS.marks} marcas`
    }
    if (isFormulaType(field.type)) {
      const error = formulaLengthError(field, label)
      if (error) return error
    }
    if (field.type === 'LISTA') {
      const columns = field.columns ?? []
      if (!columns.length) return `${label}: crie pelo menos uma coluna`
      if (columns.length > SHEET_LIMITS.columns) return `${label}: até ${SHEET_LIMITS.columns} colunas`
      if (columns.some((c) => !c.label.trim())) return `${label}: dê um nome para cada coluna`
      if (columns.some((c) => c.label.trim().length > SHEET_LIMITS.column)) return `${label}: nomes de coluna com até ${SHEET_LIMITS.column} caracteres`
    }
  }
  return formulasError(fields, scope)
}

/**
 * Ponto de partida da ficha de NPC: os campos da ficha de personagem, sem o Recurso que é a
 * Vida da peça (a Vida do NPC é digitada nele). Os ids ficam iguais: o Atributo da iniciativa
 * continua valendo para os NPCs.
 */
export function npcFieldsFromSheet(fields: readonly SheetField[], lifeField: string | null): SheetField[] {
  return fields.filter((f) => !f.id || f.id !== lifeField).map((f) => ({ ...f }))
}

/** Leva o item da posição `from` para a `to` (arrastar); fora da lista não faz nada. */
export function moveTo<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list
  const copy = [...list]
  const [item] = copy.splice(from, 1)
  copy.splice(to, 0, item!)
  return copy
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

export interface SheetSection {
  key: string
  /** Nome da seção (`null` = os campos antes da primeira seção, sem título). */
  title: string | null
  fields: SavedSheetField[]
}

/**
 * Partes da ficha como ela aparece: com seções, cada uma com os campos que vêm abaixo dela, na
 * ordem do dono (os de antes da primeira ficam no topo, sem título); sem seções, os grupos por
 * tipo (Atributos, Perícias…). Partes vazias saem.
 */
export function sheetSections(fields: SavedSheetField[]): SheetSection[] {
  if (!usesSections(fields)) return groupSheetFields(fields).map((g) => ({ key: g.info.type, title: g.info.group, fields: g.fields }))
  const sections: SheetSection[] = [{ key: 'topo', title: null, fields: [] }]
  for (const field of fields) {
    if (isSection(field)) sections.push({ key: field.id, title: field.label, fields: [] })
    else sections[sections.length - 1]!.fields.push(field)
  }
  return sections.filter((s) => s.fields.length)
}

/**
 * Campos da prévia ao vivo do editor (ainda sem salvar): sem nome vira "(sem nome)", as opções
 * da Escolha já limpas e as Marcas dentro da faixa, como a ficha vai ficar.
 */
export function previewFields(fields: readonly SheetField[]): SavedSheetField[] {
  return fields.map((f, i) => ({
    ...f,
    id: f.id || `previa-${i}`,
    label: f.label.trim() || '(sem nome)',
    ...(f.type === 'ESCOLHA' && { options: cleanOptions(f.options) }),
    ...(f.type === 'MARCAS' && { marks: marksOf(f) }),
    ...(isFormulaType(f.type) && { formula: f.formula?.trim() ?? '' }),
    ...(f.type === 'LISTA' && {
      columns: (f.columns ?? []).map((c, j) => ({ id: c.id || `previa-${j}`, label: c.label.trim() || '(sem nome)', type: c.type })),
    }),
  }))
}

export function isResource(value: SheetValue | undefined): value is ResourceValue {
  return !!value && typeof value === 'object' && !Array.isArray(value) && typeof value.max === 'number'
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

/** Marcador marcado? */
export function checkedValue(values: SheetValues, id: string): boolean {
  return values[id] === true
}

/** Quantas Marcas estão marcadas (entre 0 e o total). */
export function marksValue(values: SheetValues, field: SavedSheetField): number {
  const v = values[field.id]
  return typeof v === 'number' ? Math.min(marksOf(field), Math.max(0, Math.trunc(v))) : 0
}

/** Recurso com o atual entre 0 e o máximo (sem valor = 0/0). */
export function resourceValue(values: SheetValues, id: string): ResourceValue {
  const v = values[id]
  if (!isResource(v)) return { current: 0, max: 0 }
  const max = Math.max(0, Math.trunc(v.max))
  return { max, current: Math.min(max, Math.max(0, Math.trunc(v.current ?? max))) }
}

/** Números dos campos (com os Calculados) e as Rolagens prontas, para mostrar a ficha. */
export interface SheetContext {
  numbers: Record<string, number>
  rolls: Record<string, string>
  /** Dados escritos numa linha da Lista, prontos (`1d8 + {FOR}` → `1d8+3`). */
  roll: (formula: string) => string
}

/** `base`: atributos da ficha base (para {FOR}…; sem eles, 10). */
export function sheetContext(fields: readonly SavedSheetField[], values: SheetValues, base?: BaseAttributes | null): SheetContext {
  const rolls: Record<string, string> = {}
  for (const field of fields) {
    const roll = sheetRollFormula(field, fields, values, base)
    if (roll !== null) rolls[field.id] = roll
  }
  const numbers = sheetNumbers(fields, values, base)
  return { numbers, rolls, roll: (formula) => resolveRoll(formula, fields, numbers, base) }
}

// ── Listas ──

/** Linhas da Lista como estão nos valores (no formulário, também as ainda vazias). */
export function listRows(values: SheetValues, field: Pick<SheetField, 'id'>): ListRow[] {
  const rows = field.id ? values[field.id] : undefined
  return Array.isArray(rows) ? rows : []
}

/** Nome da linha (como no chat): o texto da primeira coluna Texto preenchida, ou "Armas 2". */
export function listRowTitle(field: SavedSheetField, row: ListRow, index: number): string {
  const column = (field.columns ?? []).find((c) => c.type === 'TEXTO' && c.id && typeof row[c.id] === 'string' && row[c.id])
  return column ? String(row[column.id!]) : `${field.label} ${index + 1}`
}

/** O que mostrar numa célula ("—" vazia); a Rolagem, já com os valores da ficha. */
export function listCellText(row: ListRow, column: SheetColumn, context?: SheetContext): string {
  const cell = column.id ? row[column.id] : undefined
  if (cell === undefined || cell === '') return '—'
  if (column.type === 'ROLAGEM' && typeof cell === 'string') return context ? context.roll(cell) : cell
  return String(cell)
}

/** Linhas para salvar: textos sem espaços nas pontas, números na faixa; células e linhas vazias saem. */
function listPayload(field: SheetField, rows: ListRow[]): ListRow[] {
  const out: ListRow[] = []
  for (const row of rows.slice(0, SHEET_LIMITS.rows)) {
    const clean: ListRow = {}
    for (const column of field.columns ?? []) {
      const cell = column.id ? row[column.id] : undefined
      if (column.type === 'NUMERO') {
        if (typeof cell === 'number' && Number.isFinite(cell)) clean[column.id!] = Math.min(SHEET_LIMITS.number, Math.max(-SHEET_LIMITS.number, Math.trunc(cell)))
      } else if (typeof cell === 'string' && cell.trim()) {
        clean[column.id!] = cell.trim().slice(0, SHEET_LIMITS.cell)
      }
    }
    if (Object.keys(clean).length) out.push(clean)
  }
  return out
}

/** O que mostrar na ficha para um campo ("—" quando está vazio). O Calculado e a Rolagem precisam do `context`. */
export function displayValue(field: SavedSheetField, values: SheetValues, context?: SheetContext): string {
  if (field.type === 'SECAO') return ''
  if (field.type === 'CALCULADO') return String(context?.numbers[field.id] ?? 0)
  if (field.type === 'ROLAGEM') return context?.rolls[field.id] ?? field.formula ?? ''
  if (field.type === 'LISTA') {
    const count = listRows(values, field).length
    return count ? `${count} ${count === 1 ? 'item' : 'itens'}` : '—'
  }
  if (field.type === 'TEXTO' || field.type === 'ESCOLHA') return textValue(values, field.id) || '—'
  if (field.type === 'MARCADOR') return checkedValue(values, field.id) ? 'Sim' : 'Não'
  if (field.type === 'MARCAS') return `${marksValue(values, field)}/${marksOf(field)}`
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
    if (v === undefined || v === '' || field.type === 'SECAO' || isFormulaType(field.type)) continue
    if (field.type === 'LISTA') {
      const rows = Array.isArray(v) ? listPayload(field, v) : []
      if (rows.length) out[field.id] = rows
    } else if (field.type === 'TEXTO') {
      const text = typeof v === 'string' ? v.trim() : ''
      if (text) out[field.id] = text
    } else if (field.type === 'MARCADOR') {
      if (v === true) out[field.id] = true
    } else if (field.type === 'ESCOLHA') {
      if (typeof v === 'string' && cleanOptions(field.options).includes(v)) out[field.id] = v
    } else if (field.type === 'MARCAS') {
      const marked = marksValue(values, field)
      if (marked) out[field.id] = marked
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

/** Campos que a mesa muda com toques (dono ou Mestre): o atual do Recurso, as Marcas e o Marcador. */
export const TABLE_EDITABLE_TYPES: readonly SheetFieldType[] = ['RECURSO', 'MARCAS', 'MARCADOR']

/**
 * Valor novo de um campo mudado na mesa (o mesmo cálculo do servidor, para a tela mudar na hora):
 * o atual do Recurso, quantas Marcas ou o Marcador (`current` > 0 = marcado). `null` = não muda na mesa.
 */
export function tableFieldValue(field: SavedSheetField, values: SheetValues, current: number): SheetValue | null {
  if (field.type === 'RECURSO') {
    const { max } = resourceValue(values, field.id)
    return { max, current: Math.min(max, Math.max(0, Math.trunc(current))) }
  }
  if (field.type === 'MARCAS') return Math.min(marksOf(field), Math.max(0, Math.trunc(current)))
  if (field.type === 'MARCADOR') return current > 0
  return null
}

/** Tocar na bolinha `index` (0 = a primeira): marca até ela; tocar na última marcada desmarca essa. */
export function marksAfterTap(marked: number, index: number): number {
  return marked === index + 1 ? index : index + 1
}

// ── Partes da ficha base do RPG Maker (espelho de backend/.../systems/domain/base-parts.ts) ──

export const BASE_PARTS: { part: BasePart; label: string; hint: string }[] = [
  { part: 'ARQUETIPO', label: 'Arquétipo', hint: 'Só no RPG Maker: a classe com o atributo da Centelha, Centelha e Brasa.' },
  { part: 'ATRIBUTOS', label: 'Atributos', hint: 'FOR, DES, CON, INT, EDU, PRE, TAM e POD, com Vida, Alma e Movimento (a DES é a iniciativa).' },
  { part: 'PERICIAS', label: 'Perícias', hint: 'As 31 perícias do RPG Maker.' },
  { part: 'HABILIDADES', label: 'Habilidades', hint: 'Habilidades criadas pelo jogador, além das da classe.' },
]
export const ALL_BASE_PARTS: BasePart[] = BASE_PARTS.map((p) => p.part)

/**
 * Partes que um sistema criado por um usuário pode usar. O Arquétipo (Ashen, Shard, Lumen,
 * Centelha e Brasa) é só do RPG Maker (decisão do autor em 2026-12-12); os outros sistemas têm
 * classes próprias, no menu Classes.
 */
export const USER_BASE_PARTS = BASE_PARTS.filter((p) => p.part !== 'ARQUETIPO')
export const DEFAULT_USER_BASE_PARTS: BasePart[] = USER_BASE_PARTS.map((p) => p.part)

/** Partes de um sistema de usuário (nova ou cópia): as dadas, sem o Arquétipo. */
export const userBaseParts = (parts: readonly BasePart[] = DEFAULT_USER_BASE_PARTS): BasePart[] => parts.filter((p) => p !== 'ARQUETIPO')

/** Parte → parte de que ela precisa (o Arquétipo usa os Atributos). */
export const BASE_PART_NEEDS: Partial<Record<BasePart, BasePart>> = { ARQUETIPO: 'ATRIBUTOS' }

export const basePartLabel = (part: BasePart) => BASE_PARTS.find((p) => p.part === part)!.label

/** Partes da ficha (sem a informação, como fichas antigas: a ficha completa). */
export function partsOf(system?: { baseParts?: BasePart[] } | null): BasePart[] {
  return system?.baseParts ?? ALL_BASE_PARTS
}

export const hasPart = (parts: readonly BasePart[], part: BasePart) => parts.includes(part)

/**
 * Liga ou desliga uma parte levando as dependências junto (ligar o Arquétipo liga os Atributos;
 * desligar os Atributos desliga o Arquétipo).
 */
export function toggleBasePart(parts: readonly BasePart[], part: BasePart, on: boolean): BasePart[] {
  const next = new Set(parts)
  if (on) {
    let p: BasePart | undefined = part
    while (p) {
      next.add(p)
      p = BASE_PART_NEEDS[p]
    }
  } else {
    const drop = (p: BasePart) => {
      next.delete(p)
      for (const [dependent, need] of Object.entries(BASE_PART_NEEDS) as [BasePart, BasePart][]) if (need === p && next.has(dependent)) drop(dependent)
    }
    drop(part)
  }
  return ALL_BASE_PARTS.filter((p) => next.has(p))
}

/** Recursos do sistema que podem ser a Vida da peça na mesa (só sem os Atributos). */
export function lifeFieldOptions(fields: readonly SheetField[]): { id: string; label: string }[] {
  return fields.filter((f): f is SavedSheetField => f.type === 'RECURSO' && !!f.id && !!f.label.trim()).map((f) => ({ id: f.id, label: f.label.trim() }))
}

/** Campo de Vida que ainda vale para estas partes e campos (senão, nenhum). */
export function validLifeField(fields: readonly SheetField[], parts: readonly BasePart[], lifeField: string | null): string | null {
  if (!lifeField || hasPart(parts, 'ATRIBUTOS')) return null
  return lifeFieldOptions(fields).some((o) => o.id === lifeField) ? lifeField : null
}

/** Atributos do sistema que podem ser o teste de iniciativa. */
export function initiativeFieldOptions(fields: readonly SheetField[]): { id: string; label: string }[] {
  return fields.filter((f): f is SavedSheetField => f.type === 'ATRIBUTO' && !!f.id && !!f.label.trim()).map((f) => ({ id: f.id, label: f.label.trim() }))
}

/** Atributo da iniciativa que ainda vale para estes campos (senão, nenhum: a DES ou 1d20). */
export function validInitiativeField(fields: readonly SheetField[], initiativeField: string | null): string | null {
  if (!initiativeField) return null
  return initiativeFieldOptions(fields).some((o) => o.id === initiativeField) ? initiativeField : null
}

/**
 * O que o teste de iniciativa usa (espelha `initiativeSource` do backend): o Atributo escolhido,
 * a DES (com os Atributos da ficha base) ou nada (`null`: cada um rola 1d20).
 */
export function initiativeAttributeLabel(fields: readonly SheetField[], parts: readonly BasePart[], initiativeField: string | null): string | null {
  const chosen = initiativeFieldOptions(fields).find((o) => o.id === initiativeField)
  if (chosen) return chosen.label
  return hasPart(parts, 'ATRIBUTOS') ? 'DES' : null
}

/** Id para um campo novo, criado no navegador (para a Vida na mesa poder apontar para ele antes de salvar). */
export function newFieldId(taken: readonly (string | undefined)[]): string {
  let n = taken.length + 1
  while (taken.includes(`c${n}`)) n++
  return `c${n}`
}

// ── Atributo de cada perícia (regras D20_MODIFICADOR e D20_DADOS_ATRIBUTO) ──

/** Atributos da lista que uma perícia pode usar (com nome). */
export function attributeOptions(fields: readonly SheetField[]): { id: string; label: string }[] {
  return fields.filter((f): f is SavedSheetField => f.type === 'ATRIBUTO' && !!f.id && !!f.label.trim()).map((f) => ({ id: f.id, label: f.label.trim() }))
}

/** Atributo da perícia, se ainda valer (só perícias, e só um atributo da lista). */
export function fieldAttribute(fields: readonly SheetField[], field: SheetField): string | undefined {
  if (field.type !== 'PERICIA' || !field.attribute) return undefined
  return fields.some((f) => f.id === field.attribute && f.type === 'ATRIBUTO') ? field.attribute : undefined
}

/** Nome do atributo da perícia, para mostrar ao lado dela ("Furtividade · Destreza"). */
export function fieldAttributeLabel(fields: readonly SheetField[], field: SheetField): string | null {
  const id = fieldAttribute(fields, field)
  return id ? (fields.find((f) => f.id === id)?.label.trim() ?? null) : null
}

/**
 * Sigla do atributo da perícia, para a ficha da mesa (pouco espaço): a que estiver entre
 * parênteses no nome ("Força (FOR)") ou as 3 primeiras letras ("Destreza" → "DES").
 */
export function fieldAttributeShort(fields: readonly SheetField[], field: SheetField): string | null {
  const label = fieldAttributeLabel(fields, field)
  if (!label) return null
  const inParens = /\(([^)]{1,6})\)\s*$/.exec(label)
  return (inParens ? inParens[1]! : label.slice(0, 3)).toLocaleUpperCase('pt-BR')
}
