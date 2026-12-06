import { randomInt } from 'node:crypto'

/**
 * Dados (puros, sem banco). Lê fórmulas como `1d20+3`, `2d6+1d4-1`,
 * `4d6kh3` (soma os 3 maiores) ou `2d20kl1` (desvantagem: fica o menor), e rola.
 * `3#1d20+3` repete a rolagem 3 vezes, cada uma com o seu resultado.
 * O sorteio usa `crypto.randomInt` (o servidor é quem rola, ninguém trapaceia).
 */
export const DICE_LIMITS = {
  maxLength: 100,
  maxTerms: 10,
  /** Dados num termo (`50d6`). */
  maxCount: 50,
  /** Dados na rolagem inteira. */
  maxTotalDice: 100,
  minSides: 2,
  maxSides: 1000,
  /** Valor máximo de um número somado (`+1000`). */
  maxFlat: 1000,
  /** Repetições no `N#` (`3#1d20+3`). */
  maxRepeat: 20,
} as const

export interface DiceTerm {
  kind: 'dice'
  sign: 1 | -1
  count: number
  sides: number
  /** Ficar só com os N maiores (`kh`) ou menores (`kl`). */
  keep?: { mode: 'kh' | 'kl'; count: number }
}

export interface FlatTerm {
  kind: 'flat'
  sign: 1 | -1
  value: number
}

export type Term = DiceTerm | FlatTerm

export type ParseResult = { ok: true; formula: string; terms: Term[] } | { ok: false; error: string }

export interface RolledDice extends DiceTerm {
  rolls: number[]
  /** Quais dados contam (com `kh`/`kl`, alguns ficam de fora). */
  kept: boolean[]
  subtotal: number
}

export interface RolledFlat extends FlatTerm {
  subtotal: number
}

export interface RollResult {
  formula: string
  terms: (RolledDice | RolledFlat)[]
  total: number
}

const DICE_PATTERN = /^(\d*)d(\d+|%)(?:(kh|kl)(\d+))?$/

/** Lê a fórmula. Em caso de erro, a mensagem é para o jogador. */
export function parseFormula(input: string): ParseResult {
  const compact = input.replace(/\s+/g, '').toLowerCase()
  if (!compact) return { ok: false, error: 'Digite uma rolagem, como 1d20+3' }
  if (compact.length > DICE_LIMITS.maxLength) return { ok: false, error: 'Rolagem longa demais' }

  const parts = compact.split(/(?=[+-])/)
  if (parts.length > DICE_LIMITS.maxTerms) return { ok: false, error: `Use no máximo ${DICE_LIMITS.maxTerms} partes na rolagem` }

  const terms: Term[] = []
  for (const part of parts) {
    const sign: 1 | -1 = part.startsWith('-') ? -1 : 1
    const body = part.replace(/^[+-]/, '')
    if (!body) return { ok: false, error: 'Faltou algo entre os sinais da rolagem' }

    if (/^\d+$/.test(body)) {
      const value = Number(body)
      if (value > DICE_LIMITS.maxFlat) return { ok: false, error: `Números de até ${DICE_LIMITS.maxFlat}` }
      terms.push({ kind: 'flat', sign, value })
      continue
    }

    const match = body.match(DICE_PATTERN)
    if (!match) return { ok: false, error: `Não entendi “${body}”. Use algo como 2d6+3` }
    const count = match[1] ? Number(match[1]) : 1
    const sides = match[2] === '%' ? 100 : Number(match[2])
    if (count < 1 || count > DICE_LIMITS.maxCount) return { ok: false, error: `Role de 1 a ${DICE_LIMITS.maxCount} dados de cada vez` }
    if (sides < DICE_LIMITS.minSides || sides > DICE_LIMITS.maxSides) {
      return { ok: false, error: `Os dados vão de d${DICE_LIMITS.minSides} a d${DICE_LIMITS.maxSides}` }
    }
    const term: DiceTerm = { kind: 'dice', sign, count, sides }
    if (match[3]) {
      const keep = Number(match[4])
      if (keep < 1 || keep > count) return { ok: false, error: `Em ${body}, fique com 1 a ${count} dados` }
      term.keep = { mode: match[3] as 'kh' | 'kl', count: keep }
    }
    terms.push(term)
  }

  const dice = terms.filter((t): t is DiceTerm => t.kind === 'dice')
  if (!dice.length) return { ok: false, error: 'Inclua pelo menos um dado, como 1d20' }
  if (dice.reduce((sum, t) => sum + t.count, 0) > DICE_LIMITS.maxTotalDice) {
    return { ok: false, error: `No máximo ${DICE_LIMITS.maxTotalDice} dados por rolagem` }
  }
  return { ok: true, formula: formatTerms(terms), terms }
}

/** Fórmula "limpa" (minúsculas, sem espaços): `2d20kh1+3`. */
export function formatTerms(terms: Term[]): string {
  return terms
    .map((t, i) => {
      const sign = t.sign < 0 ? '-' : i === 0 ? '' : '+'
      if (t.kind === 'flat') return `${sign}${t.value}`
      const keep = t.keep ? `${t.keep.mode}${t.keep.count}` : ''
      return `${sign}${t.count}d${t.sides}${keep}`
    })
    .join('')
}

/** Sorteio de 1 a `sides` (justo, do `node:crypto`). */
export const cryptoDie = (sides: number) => randomInt(1, sides + 1)

/** Rola os termos já lidos. `die` pode ser trocado nos testes. */
export function rollTerms(formula: string, terms: Term[], die: (sides: number) => number = cryptoDie): RollResult {
  const rolled = terms.map((term) => {
    if (term.kind === 'flat') return { ...term, subtotal: term.sign * term.value }
    const rolls = Array.from({ length: term.count }, () => die(term.sides))
    const kept = keptMask(rolls, term.keep)
    const sum = rolls.reduce((acc, value, i) => acc + (kept[i] ? value : 0), 0)
    return { ...term, rolls, kept, subtotal: term.sign * sum }
  })
  return { formula, terms: rolled, total: rolled.reduce((acc, t) => acc + t.subtotal, 0) }
}

/** Marca os dados que contam (empate: o primeiro rolado fica). */
function keptMask(rolls: number[], keep: DiceTerm['keep']): boolean[] {
  if (!keep) return rolls.map(() => true)
  const order = rolls
    .map((value, index) => ({ value, index }))
    .sort((a, b) => (keep.mode === 'kh' ? b.value - a.value : a.value - b.value) || a.index - b.index)
  const keptIndexes = new Set(order.slice(0, keep.count).map((r) => r.index))
  return rolls.map((_, i) => keptIndexes.has(i))
}

export type RepeatParseResult =
  | { ok: true; formula: string; times: number; base: string; terms: Term[] }
  | { ok: false; error: string }

/**
 * Rolagem repetida: o primeiro resultado fica em cima (quem não conhece `repeat`
 * mostra só ele) e todos os resultados vão em `repeat`, na ordem.
 */
export interface RepeatedRollResult extends RollResult {
  repeat?: RollResult[]
}

/**
 * Lê a fórmula com repetição opcional: `3#1d20+3` = três vezes `1d20+3`.
 * Sem `#` (ou com `1#`), é uma rolagem comum. O limite de dados soma todas as repetições.
 */
export function parseRepeatFormula(input: string): RepeatParseResult {
  const compact = input.replace(/\s+/g, '')
  const match = compact.match(/^(\d+)#(.*)$/)
  if (!match) {
    if (compact.includes('#')) return { ok: false, error: 'Para repetir, ponha o número antes do #, como 3#1d20+3' }
    const parsed = parseFormula(compact)
    return parsed.ok ? { ok: true, formula: parsed.formula, times: 1, base: parsed.formula, terms: parsed.terms } : parsed
  }
  const times = Number(match[1])
  if (times < 1 || times > DICE_LIMITS.maxRepeat) return { ok: false, error: `Repita de 1 a ${DICE_LIMITS.maxRepeat} vezes` }
  const parsed = parseFormula(match[2]!)
  if (!parsed.ok) return parsed
  const dice = parsed.terms.reduce((sum, t) => sum + (t.kind === 'dice' ? t.count : 0), 0)
  if (dice * times > DICE_LIMITS.maxTotalDice) {
    return { ok: false, error: `No máximo ${DICE_LIMITS.maxTotalDice} dados por rolagem (somando as repetições)` }
  }
  const formula = times === 1 ? parsed.formula : `${times}#${parsed.formula}`
  return { ok: true, formula, times, base: parsed.formula, terms: parsed.terms }
}

/** Rola `times` vezes. Uma vez só = a rolagem comum (sem `repeat`). */
export function rollRepeated(parsed: Extract<RepeatParseResult, { ok: true }>, die: (sides: number) => number = cryptoDie): RepeatedRollResult {
  const results = Array.from({ length: parsed.times }, () => rollTerms(parsed.base, parsed.terms, die))
  const first = results[0]!
  return parsed.times === 1 ? first : { ...first, formula: parsed.formula, repeat: results }
}

/** Atalho: lê e rola (lança erro com a mensagem amigável se a fórmula for inválida). */
export function roll(input: string, die?: (sides: number) => number): RollResult {
  const parsed = parseFormula(input)
  if (!parsed.ok) throw new Error(parsed.error)
  return rollTerms(parsed.formula, parsed.terms, die)
}
