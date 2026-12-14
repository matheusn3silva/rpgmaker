/**
 * Campos com fórmula da ficha do sistema (Fase 6b):
 *  - CALCULADO: uma conta com números e outros campos, só leitura: `({FOR} - 10) / 2`,
 *    `10 + {Agilidade}`. Aceita + − × ÷ e parênteses; o resultado arredonda para baixo
 *    (como o modificador do D&D: (9 − 10) / 2 = −1).
 *  - ROLAGEM: dados com campos, que a mesa rola no chat: `1d20 + {Mod. Força}`, `2d6 + {FOR} - 1`.
 *    Partes somadas ou subtraídas, como nas rolagens livres (`tables/domain/dice.ts`).
 *
 * Um campo entra pelo nome entre chaves (`{Força}`) ou pela sigla entre parênteses no nome
 * ("Força (FOR)" → `{FOR}`), sem diferença de maiúsculas e acentos. Na ficha de personagem de
 * um sistema com os Atributos da ficha base, `{FOR}`, `{DES}`… (ou `{Força}`…) usam os
 * atributos do RPG Maker. Nada disso é guardado: o valor sai na hora, dos outros campos.
 * Espelhada em frontend/src/domain/sheet-formula.ts.
 */
import { ATTRIBUTE_KEYS, ATTRIBUTE_LABELS, DEFAULT_ATTRIBUTE_VALUE, type AttributeKey } from '../../characters/domain/attributes'
import { parseFormula } from '../../tables/domain/dice'
import { readResource, SHEET_LIMITS, type SheetField, type SheetFieldType, type SheetValues } from './sheet-template'

const ROLL_HINT = 'use dados, números e {campos} somados, como 1d20 + {FOR}'

/** Tipos de campo que têm um número para as fórmulas (o Recurso vale o atual; o Marcador, 1 ou 0). */
const NUMERIC_TYPES: readonly SheetFieldType[] = ['ATRIBUTO', 'PERICIA', 'NUMERO', 'RECURSO', 'MARCAS', 'MARCADOR', 'CALCULADO']

/** Atributos da ficha base pelas siglas da ficha do RPG Maker. */
const BASE_ABBREVIATIONS: Record<string, AttributeKey> = {
  for: 'strength',
  des: 'dexterity',
  con: 'constitution',
  int: 'intelligence',
  edu: 'education',
  pre: 'presence',
  tam: 'size',
  pod: 'power',
}

export type BaseAttributes = Partial<Record<AttributeKey, number>>

/** O que uma fórmula pode usar além dos campos da ficha: os Atributos da ficha base (só na ficha de personagem). */
export interface FormulaScope {
  baseAttributes: boolean
}

/** Nome comparável: sem acentos, minúsculas e espaços simples. */
export function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Sigla entre parênteses no fim do nome ("Força (FOR)" → "for"). */
function abbreviation(label: string): string | null {
  const match = /\(([^)]{1,6})\)\s*$/.exec(label)
  return match ? normalizeName(match[1]!) : null
}

export type FormulaRef = { kind: 'field'; field: SheetField } | { kind: 'base'; key: AttributeKey }

/** Quem é `{nome}`: um campo da ficha (pelo nome ou pela sigla) ou, se valer, um atributo da ficha base. */
export function resolveRef(name: string, fields: readonly SheetField[], scope: FormulaScope): FormulaRef | null {
  const wanted = normalizeName(name)
  if (!wanted) return null
  const usable = fields.filter((f) => f.type !== 'SECAO')
  const field = usable.find((f) => normalizeName(f.label) === wanted) ?? usable.find((f) => abbreviation(f.label) === wanted)
  if (field) return { kind: 'field', field }
  if (!scope.baseAttributes) return null
  const key = BASE_ABBREVIATIONS[wanted] ?? ATTRIBUTE_KEYS.find((k) => normalizeName(ATTRIBUTE_LABELS[k]) === wanted)
  return key ? { kind: 'base', key } : null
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

/** Só dados, números, sinais e `{campos}` (o resto da rolagem quem confere é o leitor de dados). */
const ROLL_CHARS = /^[0-9dkhl%+\-−–\s]*$/i

/** Troca cada `{campo}` pelo valor e acerta os sinais (`+ -2` vira `-2`). */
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

/** A rolagem (sem olhar os campos) está certa? Mensagem para o jogador; `null` = certa. */
function rollSyntaxError(formula: string): string | null {
  if (formula.split(/\{[^{}]*\}/).some((part) => !ROLL_CHARS.test(part))) return ROLL_HINT
  const parsed = parseFormula(substituteRoll(formula, () => 1))
  return parsed.ok ? null : parsed.error
}

// ── Validação (ao salvar o sistema) ──

/**
 * Confere as fórmulas dos campos CALCULADO e ROLAGEM: a conta (ou a rolagem) tem de estar
 * certa, cada `{campo}` tem de existir e ter número, e os Calculados não podem depender uns
 * dos outros em círculo. Mensagem para o dono do sistema; `null` = tudo certo.
 */
export function formulasError(fields: readonly SheetField[], scope: FormulaScope): string | null {
  const graph = new Map<string, string[]>()
  for (const field of fields) {
    if (field.type !== 'CALCULADO' && field.type !== 'ROLAGEM') continue
    const formula = field.formula ?? ''
    let names: string[]
    if (field.type === 'CALCULADO') {
      const node = parseCalc(formula)
      if (!node) return `${field.label}: a conta não está certa (use números, {campos}, + - * / e parênteses)`
      names = calcRefs(node)
    } else {
      const error = rollSyntaxError(formula)
      if (error) return `${field.label}: ${error}`
      names = rollRefs(formula)
    }
    const depends: string[] = []
    for (const name of names) {
      const ref = resolveRef(name, fields, scope)
      if (!ref) return `${field.label}: não achei o campo {${name.trim()}}`
      if (ref.kind === 'base') continue
      if (ref.field.id === field.id) return `${field.label}: a fórmula não pode usar o próprio campo`
      if (!NUMERIC_TYPES.includes(ref.field.type)) return `${field.label}: {${name.trim()}} não tem número`
      if (ref.field.type === 'CALCULADO') depends.push(ref.field.id)
    }
    if (field.type === 'CALCULADO') graph.set(field.id, depends)
  }
  // Calculado que depende de si mesmo por outros caminhos
  const state = new Map<string, 'visiting' | 'done'>()
  const cycle = (id: string): boolean => {
    if (state.get(id) === 'done') return false
    if (state.get(id) === 'visiting') return true
    state.set(id, 'visiting')
    const found = (graph.get(id) ?? []).some(cycle)
    state.set(id, 'done')
    return found
  }
  const looped = fields.find((f) => f.type === 'CALCULADO' && cycle(f.id))
  return looped ? `${looped.label}: as fórmulas não podem depender umas das outras em círculo` : null
}

// ── Valores (na ficha e na mesa) ──

/**
 * Número de cada campo para as fórmulas, com os Calculados já feitos: Atributo, Perícia e
 * Número (vazio = 0), o atual do Recurso, quantas Marcas e o Marcador (1 ou 0). `base` =
 * atributos da ficha base (sem o valor, 10).
 */
export function sheetNumbers(fields: readonly SheetField[], values: SheetValues, base?: BaseAttributes): Record<string, number> {
  const numbers = new Map<string, number>()
  const scope: FormulaScope = { baseAttributes: true }
  const visiting = new Set<string>()

  const valueOfField = (field: SheetField): number => {
    const known = numbers.get(field.id)
    if (known !== undefined) return known
    const raw = values[field.id]
    let value = 0
    if (field.type === 'CALCULADO') {
      if (visiting.has(field.id)) return 0
      visiting.add(field.id)
      const node = parseCalc(field.formula ?? '')
      const result = node ? evaluate(node, valueOfName) : 0
      visiting.delete(field.id)
      value = Number.isFinite(result) ? Math.min(SHEET_LIMITS.number, Math.max(-SHEET_LIMITS.number, Math.floor(result))) : 0
    } else if (field.type === 'RECURSO') {
      value = readResource(raw)?.current ?? 0
    } else if (field.type === 'MARCADOR') {
      value = raw === true ? 1 : 0
    } else if (typeof raw === 'number' && Number.isFinite(raw)) {
      value = raw
    }
    numbers.set(field.id, value)
    return value
  }
  const valueOfName = (name: string): number => {
    const ref = resolveRef(name, fields, scope)
    if (!ref) return 0
    if (ref.kind === 'base') return base?.[ref.key] ?? DEFAULT_ATTRIBUTE_VALUE
    return NUMERIC_TYPES.includes(ref.field.type) ? valueOfField(ref.field) : 0
  }

  for (const field of fields) if (NUMERIC_TYPES.includes(field.type)) valueOfField(field)
  // Sem protótipo: um campo com id "constructor" não pega nada que não seja dele
  return Object.assign(Object.create(null) as Record<string, number>, Object.fromEntries(numbers))
}

/**
 * Confere as rolagens escritas nas linhas das Listas (colunas Rolagem) ao salvar a ficha: os
 * dados certos e cada `{campo}` existindo e com número. Mensagem para o jogador; `null` = certas.
 */
export function listRollsError(fields: readonly SheetField[], values: SheetValues, scope: FormulaScope): string | null {
  for (const field of fields) {
    const rows = values[field.id]
    if (field.type !== 'LISTA' || !Array.isArray(rows)) continue
    for (const [index, row] of rows.entries()) {
      for (const column of field.columns ?? []) {
        const formula = row[column.id]
        if (column.type !== 'ROLAGEM' || typeof formula !== 'string' || !formula) continue
        const where = `${field.label} (linha ${index + 1}, ${column.label})`
        const error = rollSyntaxError(formula)
        if (error) return `${where}: ${error}`
        for (const name of rollRefs(formula)) {
          const ref = resolveRef(name, fields, scope)
          if (!ref) return `${where}: não achei o campo {${name.trim()}}`
          if (ref.kind === 'field' && !NUMERIC_TYPES.includes(ref.field.type)) return `${where}: {${name.trim()}} não tem número`
        }
      }
    }
  }
  return null
}

/** Rolagem de uma linha da Lista pronta para os dados, com os valores dos `{campos}` da ficha. */
export function listRollFormula(formula: string, fields: readonly SheetField[], values: SheetValues, base?: BaseAttributes): string {
  const numbers = sheetNumbers(fields, values, base)
  const scope: FormulaScope = { baseAttributes: true }
  return substituteRoll(formula, (name) => {
    const ref = resolveRef(name, fields, scope)
    if (!ref) return 0
    if (ref.kind === 'base') return base?.[ref.key] ?? DEFAULT_ATTRIBUTE_VALUE
    return numbers[ref.field.id] ?? 0
  })
}

/** Rolagem pronta para os dados (`1d20 + {FOR}` com FOR 3 → `1d20+3`); `null` se o campo não é uma Rolagem. */
export function sheetRollFormula(field: SheetField, fields: readonly SheetField[], values: SheetValues, base?: BaseAttributes): string | null {
  if (field.type !== 'ROLAGEM' || !field.formula) return null
  const numbers = sheetNumbers(fields, values, base)
  const scope: FormulaScope = { baseAttributes: true }
  return substituteRoll(field.formula, (name) => {
    const ref = resolveRef(name, fields, scope)
    if (!ref) return 0
    if (ref.kind === 'base') return base?.[ref.key] ?? DEFAULT_ATTRIBUTE_VALUE
    return numbers[ref.field.id] ?? 0
  })
}
