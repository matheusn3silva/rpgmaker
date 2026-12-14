/**
 * Campos com fórmula da ficha do sistema (puro, sem Vue): o Calculado mostra uma conta com outros
 * campos (`({FOR} - 10) / 2`, arredondada para baixo) e a Rolagem rola dados com campos
 * (`1d20 + {Mod. Força}`) no chat da mesa. Um campo entra pelo nome entre chaves ou pela sigla
 * entre parênteses no nome ("Força (FOR)" → `{FOR}`), sem diferença de maiúsculas e acentos; na
 * ficha de personagem com os Atributos da ficha base, `{FOR}`, `{DES}`… usam os do RPG Maker.
 * Espelho de backend/src/modules/systems/domain/sheet-formula.ts (o servidor confere e rola de verdade).
 */
import { ATTRIBUTES } from '@/domain/labels'
import type { CharacterAttributes } from '@/types/character.types'
import type { SheetField, SheetFieldType, SheetValues } from '@/types/system.types'

/** Iguais ao servidor. */
export const FORMULA_LIMIT = 100
export const FORMULA_TYPES: readonly SheetFieldType[] = ['CALCULADO', 'ROLAGEM']
export const isFormulaType = (type: SheetFieldType) => FORMULA_TYPES.includes(type)

/** Tipos de campo que têm número para as fórmulas (o Recurso vale o atual; o Marcador, 1 ou 0). */
const NUMERIC_TYPES: readonly SheetFieldType[] = ['ATRIBUTO', 'PERICIA', 'NUMERO', 'RECURSO', 'MARCAS', 'MARCADOR', 'CALCULADO']

/** Valor de um atributo da ficha base sem a ficha (como no servidor). */
const DEFAULT_ATTRIBUTE = 10

export type BaseAttributes = Partial<CharacterAttributes>

export interface FormulaScope {
  /** A ficha de personagem do sistema usa os Atributos da ficha base: `{FOR}`… valem. */
  baseAttributes: boolean
}

export function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function abbreviation(label: string): string | null {
  const match = /\(([^)]{1,6})\)\s*$/.exec(label)
  return match ? normalizeName(match[1]!) : null
}

export type FormulaRef = { kind: 'field'; field: SheetField } | { kind: 'base'; key: keyof CharacterAttributes }

/** Quem é `{nome}`: um campo da ficha (pelo nome ou pela sigla) ou, se valer, um atributo da ficha base. */
export function resolveRef(name: string, fields: readonly SheetField[], scope: FormulaScope): FormulaRef | null {
  const wanted = normalizeName(name)
  if (!wanted) return null
  const usable = fields.filter((f) => f.type !== 'SECAO')
  const field = usable.find((f) => normalizeName(f.label) === wanted) ?? usable.find((f) => abbreviation(f.label) === wanted)
  if (field) return { kind: 'field', field }
  if (!scope.baseAttributes) return null
  const base = ATTRIBUTES.find((a) => normalizeName(a.abbr) === wanted || normalizeName(a.label) === wanted)
  return base ? { kind: 'base', key: base.key } : null
}

/**
 * Nomes que uma fórmula pode usar, para a dica do editor: os campos com número (pela sigla, se o
 * nome tiver uma: "Força (FOR)" → FOR) e, se valerem, os atributos da ficha base. Sem o próprio campo.
 */
export function formulaNames(fields: readonly SheetField[], scope: FormulaScope, self?: SheetField): string[] {
  const names = fields
    .filter((f) => f !== self && NUMERIC_TYPES.includes(f.type) && f.label.trim())
    .map((f) => /\(([^)]{1,6})\)\s*$/.exec(f.label)?.[1] ?? f.label.trim())
  if (scope.baseAttributes) names.push(...ATTRIBUTES.map((a) => a.abbr).filter((abbr) => !names.some((n) => normalizeName(n) === normalizeName(abbr))))
  return [...new Set(names)]
}

// ── Calculado: a conta ──

type Node = { k: 'num'; v: number } | { k: 'ref'; name: string } | { k: 'neg'; a: Node } | { k: 'bin'; op: '+' | '-' | '*' | '/'; a: Node; b: Node }
type Token = { t: 'num'; v: number } | { t: 'ref'; name: string } | { t: 'op'; v: '+' | '-' | '*' | '/' } | { t: '(' } | { t: ')' }

const OPERATORS: Record<string, '+' | '-' | '*' | '/'> = { '+': '+', '-': '-', '−': '-', '–': '-', '*': '*', '×': '*', '/': '/', '÷': '/' }

function tokenize(formula: string): Token[] | null {
  const tokens: Token[] = []
  let i = 0
  while (i < formula.length) {
    const c = formula[i]!
    if (/\s/.test(c)) {
      i++
    } else if (c === '{') {
      const end = formula.indexOf('}', i)
      if (end < 0) return null
      tokens.push({ t: 'ref', name: formula.slice(i + 1, end) })
      i = end + 1
    } else if (/[0-9]/.test(c)) {
      const match = /^\d+(?:[.,]\d+)?/.exec(formula.slice(i))!
      tokens.push({ t: 'num', v: Number(match[0].replace(',', '.')) })
      i += match[0].length
    } else if (OPERATORS[c]) {
      tokens.push({ t: 'op', v: OPERATORS[c] })
      i++
    } else if (c === '(' || c === ')') {
      tokens.push({ t: c })
      i++
    } else {
      return null
    }
  }
  return tokens
}

/** Lê a conta (números, `{campos}`, + − × ÷ e parênteses); `null` = não é uma conta válida. */
export function parseCalc(formula: string): Node | null {
  const parsed = tokenize(formula)
  if (!parsed?.length) return null
  const tokens: Token[] = parsed
  let pos = 0
  const peek = () => tokens[pos]
  const isOp = (tok: Token | undefined, ...ops: string[]): tok is Extract<Token, { t: 'op' }> => tok?.t === 'op' && ops.includes(tok.v)

  function factor(depth: number): Node | null {
    if (depth > 50) return null
    const tok = peek()
    if (isOp(tok, '+', '-')) {
      pos++
      const a = factor(depth + 1)
      return a && (tok.v === '-' ? { k: 'neg', a } : a)
    }
    if (tok?.t === 'num') {
      pos++
      return { k: 'num', v: tok.v }
    }
    if (tok?.t === 'ref') {
      pos++
      return { k: 'ref', name: tok.name }
    }
    if (tok?.t === '(') {
      pos++
      const inner = expr(depth + 1)
      if (!inner || peek()?.t !== ')') return null
      pos++
      return inner
    }
    return null
  }
  function term(depth: number): Node | null {
    let a = factor(depth)
    while (a && isOp(peek(), '*', '/')) {
      const op = (tokens[pos++] as Extract<Token, { t: 'op' }>).v
      const b = factor(depth)
      a = b && { k: 'bin', op, a, b }
    }
    return a
  }
  function expr(depth: number): Node | null {
    let a = term(depth)
    while (a && isOp(peek(), '+', '-')) {
      const op = (tokens[pos++] as Extract<Token, { t: 'op' }>).v
      const b = term(depth)
      a = b && { k: 'bin', op, a, b }
    }
    return a
  }

  const root = expr(0)
  return root && pos === tokens.length ? root : null
}

function calcRefs(node: Node): string[] {
  if (node.k === 'ref') return [node.name]
  if (node.k === 'neg') return calcRefs(node.a)
  if (node.k === 'bin') return [...calcRefs(node.a), ...calcRefs(node.b)]
  return []
}

function evaluate(node: Node, valueOf: (name: string) => number): number {
  switch (node.k) {
    case 'num':
      return node.v
    case 'ref':
      return valueOf(node.name)
    case 'neg':
      return -evaluate(node.a, valueOf)
    case 'bin': {
      const a = evaluate(node.a, valueOf)
      const b = evaluate(node.b, valueOf)
      if (node.op === '+') return a + b
      if (node.op === '-') return a - b
      if (node.op === '*') return a * b
      return b === 0 ? 0 : a / b
    }
  }
}

// ── Rolagem: dados com campos ──

const ROLL_CHARS = /^[0-9dkhl%+\-−–\s]*$/i
const HAS_DIE = /\d*d(\d+|%)/i

function substituteRoll(formula: string, valueOf: (name: string) => number): string {
  const text = formula.replace(/[−–]/g, '-').replace(/\{([^{}]*)\}/g, (_, name: string) => {
    const value = Math.trunc(valueOf(name))
    return value < 0 ? `-${-value}` : String(value)
  })
  let compact = text.replace(/\s+/g, '')
  let previous = ''
  while (previous !== compact) {
    previous = compact
    compact = compact.replace(/\+-|-\+/g, '-').replace(/--/g, '+').replace(/\+\+/g, '+')
  }
  return compact.replace(/^\+/, '')
}

function rollRefs(formula: string): string[] {
  return [...formula.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!)
}

// ── Validação (mensagens iguais às do servidor) ──

/** Fórmula de um campo, como vai ser guardada; erro se vazia ou longa demais. */
export function formulaLengthError(field: Pick<SheetField, 'formula'>, label: string): string | null {
  const formula = (field.formula ?? '').trim()
  if (!formula) return `${label}: escreva a fórmula`
  if (formula.replace(/\s+/g, ' ').length > FORMULA_LIMIT) return `${label}: fórmula com até ${FORMULA_LIMIT} caracteres`
  return null
}

/**
 * Confere as fórmulas: a conta (ou a rolagem) certa, cada `{campo}` existe e tem número, e os
 * Calculados não dependem uns dos outros em círculo. `null` = tudo certo. Os limites dos dados
 * (quantos dados, quantas faces) o servidor confere ao salvar.
 */
export function formulasError(fields: readonly SheetField[], scope: FormulaScope): string | null {
  const graph = new Map<string, string[]>()
  fields.forEach((field, index) => {
    if (field.type === 'CALCULADO') graph.set(field.id ?? `#${index}`, [])
  })
  for (const [index, field] of fields.entries()) {
    if (!isFormulaType(field.type)) continue
    const label = field.label.trim()
    const formula = field.formula ?? ''
    let names: string[]
    if (field.type === 'CALCULADO') {
      const node = parseCalc(formula)
      if (!node) return `${label}: a conta não está certa (use números, {campos}, + - * / e parênteses)`
      names = calcRefs(node)
    } else {
      if (formula.split(/\{[^{}]*\}/).some((part) => !ROLL_CHARS.test(part))) return `${label}: use dados, números e {campos} somados, como 1d20 + {FOR}`
      if (!HAS_DIE.test(substituteRoll(formula, () => 1))) return `${label}: Inclua pelo menos um dado, como 1d20`
      names = rollRefs(formula)
    }
    const depends: string[] = []
    for (const name of names) {
      const ref = resolveRef(name, fields, scope)
      if (!ref) return `${label}: não achei o campo {${name.trim()}}`
      if (ref.kind === 'base') continue
      if (ref.field === field) return `${label}: a fórmula não pode usar o próprio campo`
      if (!NUMERIC_TYPES.includes(ref.field.type)) return `${label}: {${name.trim()}} não tem número`
      if (ref.field.type === 'CALCULADO') depends.push(ref.field.id ?? `#${fields.indexOf(ref.field)}`)
    }
    if (field.type === 'CALCULADO') graph.set(field.id ?? `#${index}`, depends)
  }
  const state = new Map<string, 'visiting' | 'done'>()
  const cycle = (id: string): boolean => {
    if (state.get(id) === 'done') return false
    if (state.get(id) === 'visiting') return true
    state.set(id, 'visiting')
    const found = (graph.get(id) ?? []).some(cycle)
    state.set(id, 'done')
    return found
  }
  const looped = fields.find((f, index) => f.type === 'CALCULADO' && cycle(f.id ?? `#${index}`))
  return looped ? `${looped.label.trim()}: as fórmulas não podem depender umas das outras em círculo` : null
}

// ── Valores ──

/** Limite dos números da ficha (o Calculado também fica dentro dele). */
const NUMBER_LIMIT = 9999

/**
 * Número de cada campo para as fórmulas, com os Calculados já feitos: Atributo, Perícia e
 * Número (vazio = 0), o atual do Recurso, quantas Marcas e o Marcador (1 ou 0). `base` =
 * atributos da ficha base (sem a ficha, 10).
 */
export function sheetNumbers(fields: readonly SheetField[], values: SheetValues, base?: BaseAttributes | null): Record<string, number> {
  const numbers = new Map<SheetField, number>()
  const scope: FormulaScope = { baseAttributes: true }
  const visiting = new Set<SheetField>()

  const valueOfField = (field: SheetField): number => {
    const known = numbers.get(field)
    if (known !== undefined) return known
    const raw = field.id ? values[field.id] : undefined
    let value = 0
    if (field.type === 'CALCULADO') {
      if (visiting.has(field)) return 0
      visiting.add(field)
      const node = parseCalc(field.formula ?? '')
      const result = node ? evaluate(node, valueOfName) : 0
      visiting.delete(field)
      value = Number.isFinite(result) ? Math.min(NUMBER_LIMIT, Math.max(-NUMBER_LIMIT, Math.floor(result))) : 0
    } else if (field.type === 'RECURSO') {
      if (raw && typeof raw === 'object' && !Array.isArray(raw) && typeof raw.max === 'number') {
        const max = Math.max(0, Math.trunc(raw.max))
        value = Math.min(max, Math.max(0, Math.trunc(raw.current ?? max)))
      }
    } else if (field.type === 'MARCADOR') {
      value = raw === true ? 1 : 0
    } else if (typeof raw === 'number' && Number.isFinite(raw)) {
      value = raw
    }
    numbers.set(field, value)
    return value
  }
  const valueOfName = (name: string): number => {
    const ref = resolveRef(name, fields, scope)
    if (!ref) return 0
    if (ref.kind === 'base') return base?.[ref.key] ?? DEFAULT_ATTRIBUTE
    return NUMERIC_TYPES.includes(ref.field.type) ? valueOfField(ref.field) : 0
  }

  // Sem protótipo: um campo com id "constructor" não pega nada que não seja dele
  const out: Record<string, number> = Object.create(null)
  for (const field of fields) if (field.id && NUMERIC_TYPES.includes(field.type)) out[field.id] = valueOfField(field)
  return out
}

/**
 * Dados escritos (numa Rolagem ou numa linha da Lista) prontos, com os números da ficha já feitos
 * (`sheetNumbers`): `1d8 + {FOR}` com FOR 3 → `1d8+3`.
 */
export function resolveRoll(formula: string, fields: readonly SheetField[], numbers: Record<string, number>, base?: BaseAttributes | null): string {
  const scope: FormulaScope = { baseAttributes: true }
  return substituteRoll(formula, (name) => {
    const ref = resolveRef(name, fields, scope)
    if (!ref) return 0
    if (ref.kind === 'base') return base?.[ref.key] ?? DEFAULT_ATTRIBUTE
    return (ref.field.id && numbers[ref.field.id]) || 0
  })
}

/** Rolagem pronta para os dados (`1d20 + {FOR}` com FOR 3 → `1d20+3`); `null` se não é uma Rolagem. */
export function sheetRollFormula(field: SheetField, fields: readonly SheetField[], values: SheetValues, base?: BaseAttributes | null): string | null {
  if (field.type !== 'ROLAGEM' || !field.formula?.trim()) return null
  const numbers = sheetNumbers(fields, values, base)
  const scope: FormulaScope = { baseAttributes: true }
  return substituteRoll(field.formula, (name) => {
    const ref = resolveRef(name, fields, scope)
    if (!ref) return 0
    if (ref.kind === 'base') return base?.[ref.key] ?? DEFAULT_ATTRIBUTE
    return (ref.field.id && numbers[ref.field.id]) || 0
  })
}
