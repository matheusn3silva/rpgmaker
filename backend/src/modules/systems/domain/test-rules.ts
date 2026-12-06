/**
 * Regras de TESTE (atributo/perícia) que um sistema de RPG pode usar.
 *
 * - `D20_TABELA` — o sistema oficial RPG Maker (PDF "Sistemas Importantes"):
 *   1d20 contra a tabela do valor. Normal = 21 − v; Bom = 21 − ⌊v/2⌋; Extremo = 21 − ⌊v/5⌋
 *   (acima de 20 o nível é impossível; a tabela vai até 20). 20 natural = Crítico; 1 = Desastre.
 * - `D20_MAIS_VALOR` — 1d20 + valor; o Mestre compara com a dificuldade. 20 natural = Crítico; 1 = Desastre.
 * - `D100_ABAIXO` — 1d100 (porcentagem): tirar o valor ou menos é sucesso; a metade é Bom e
 *   um quinto é Extremo. 1 = Crítico (se houver chance); 100 = Desastre.
 * - `DADOS_2D6` — 2d6 + valor por faixas: 10+ sucesso, 7–9 sucesso com custo, 6− fracasso.
 * - `D20_MODIFICADOR` — estilo 5ª edição (D&D, SRD 5.1): atributo é o valor (10, 14…) e o
 *   teste soma o modificador ⌊(v − 10) / 2⌋; perícia soma o seu valor (bônus de proficiência)
 *   e o modificador do atributo dela. O Mestre compara com a CD; 20 natural = Crítico; 1 = Desastre.
 * - `D20_DADOS_ATRIBUTO` — estilo Ordem Paranormal: rola um d20 por ponto do atributo e fica
 *   com o maior (0 = 2d20, fica o menor); perícia rola os dados do atributo dela e soma o seu
 *   valor (bônus de treino). O Mestre compara com a DT.
 *
 * Vantagem/Desvantagem: rola um dado a mais e fica com o melhor/pior
 * (no d100, "melhor" é o MENOR, porque se rola para baixo).
 */
export const TEST_RULES = ['D20_TABELA', 'D20_MAIS_VALOR', 'D100_ABAIXO', 'DADOS_2D6', 'D20_MODIFICADOR', 'D20_DADOS_ATRIBUTO'] as const
export type TestRule = (typeof TEST_RULES)[number]

export const DEFAULT_TEST_RULE: TestRule = 'D20_TABELA'

export const TEST_MODES = ['NORMAL', 'VANTAGEM', 'DESVANTAGEM'] as const
export type TestMode = (typeof TEST_MODES)[number]

export const TEST_OUTCOMES = ['CRITICO', 'EXTREMO', 'BOM', 'NORMAL', 'SUCESSO', 'PARCIAL', 'FRACASSO', 'DESASTRE'] as const
export type TestOutcome = (typeof TEST_OUTCOMES)[number]

/** Maior valor da tabela do PDF. */
export const TEST_TABLE_MAX = 20

/** Maior valor somado numa rolagem (o mesmo limite do motor de dados). */
const MAX_BONUS = 1000

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(Math.trunc(value), min), max)

/** Maior número de d20 num teste por atributo (Ordem Paranormal). */
export const MAX_ATTRIBUTE_DICE = 20

/**
 * O que está sendo testado. Nas regras que dependem disso (`D20_MODIFICADOR`,
 * `D20_DADOS_ATRIBUTO`): atributo ou perícia e, na perícia, o valor do atributo dela
 * (`null` = perícia sem atributo).
 */
export interface TestContext {
  kind: 'ATRIBUTO' | 'PERICIA'
  attribute?: number | null
}

/** Modificador da 5ª edição: 10–11 = 0, 14 = +2, 8 = −1. */
export function abilityModifier(score: number): number {
  return Math.floor((Math.trunc(score) - 10) / 2)
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `-${-n}` : '')

/**
 * Bônus somado no `D20_MODIFICADOR`: o modificador do atributo, ou o valor da perícia mais
 * o modificador do atributo dela.
 */
export function modifierBonus(value: number, context: TestContext): number {
  const bonus = context.kind === 'ATRIBUTO' ? abilityModifier(value) : Math.trunc(value) + (context.attribute == null ? 0 : abilityModifier(context.attribute))
  return clamp(bonus, -MAX_BONUS, MAX_BONUS)
}

/**
 * Dados e bônus do `D20_DADOS_ATRIBUTO`: o atributo diz quantos d20 (a perícia usa o do seu
 * atributo; sem atributo, 1); vantagem é um dado a mais e desvantagem, um a menos. Com 1
 * dado ou mais fica o maior; com 0 ou menos, rola 2 (ou mais) e fica o menor.
 */
export function attributeDice(mode: TestMode, value: number, context: TestContext): { formula: string; bonus: number } {
  const base = context.kind === 'ATRIBUTO' ? value : (context.attribute ?? 1)
  const shift = mode === 'VANTAGEM' ? 1 : mode === 'DESVANTAGEM' ? -1 : 0
  const count = clamp(base, -MAX_ATTRIBUTE_DICE, MAX_ATTRIBUTE_DICE) + shift
  const dice = count === 1 ? '1d20' : count > 1 ? `${Math.min(count, MAX_ATTRIBUTE_DICE)}d20kh1` : `${Math.min(2 - count, MAX_ATTRIBUTE_DICE)}d20kl1`
  const bonus = context.kind === 'PERICIA' ? clamp(value, -MAX_BONUS, MAX_BONUS) : 0
  return { formula: dice, bonus }
}

/** Fórmula do teste, já com o valor somado quando a regra soma. */
export function testFormula(rule: TestRule, mode: TestMode, value = 0, context: TestContext = { kind: 'ATRIBUTO' }): string {
  const bonus = clamp(value, 0, MAX_BONUS)
  const plus = bonus > 0 ? `+${bonus}` : ''
  const pick = <T>(normal: T, advantage: T, disadvantage: T) =>
    mode === 'VANTAGEM' ? advantage : mode === 'DESVANTAGEM' ? disadvantage : normal
  switch (rule) {
    case 'D20_MODIFICADOR':
      return pick('1d20', '2d20kh1', '2d20kl1') + signed(modifierBonus(value, context))
    case 'D20_DADOS_ATRIBUTO': {
      const { formula, bonus: skill } = attributeDice(mode, value, context)
      return formula + signed(skill)
    }
    case 'D20_TABELA':
      return pick('1d20', '2d20kh1', '2d20kl1')
    case 'D20_MAIS_VALOR':
      return pick('1d20', '2d20kh1', '2d20kl1') + plus
    case 'D100_ABAIXO':
      return pick('1d100', '2d100kl1', '2d100kh1')
    case 'DADOS_2D6':
      return pick('2d6', '3d6kh2', '3d6kl2') + plus
  }
}

/**
 * Limites de cada nível. Na tabela d20: número MÍNIMO no dado; no d100: número MÁXIMO.
 * `null` = nível impossível com esse valor. Regras sem níveis devolvem `null`.
 */
export interface TestThresholds {
  normal: number | null
  good: number | null
  extreme: number | null
}

/** Tabela do RPG Maker (d20). */
export function successThresholds(value: number): TestThresholds {
  const v = clamp(value, 0, TEST_TABLE_MAX)
  const at = (divisor: number) => {
    const minimum = 21 - Math.floor(v / divisor)
    return minimum <= 20 ? minimum : null
  }
  return { normal: at(1), good: at(2), extreme: at(5) }
}

/** Porcentagem (d100): até quanto é preciso tirar em cada nível. */
export function percentThresholds(value: number): TestThresholds {
  const v = clamp(value, 0, 100)
  const at = (divisor: number) => {
    const maximum = Math.floor(v / divisor)
    return maximum >= 1 ? maximum : null
  }
  return { normal: at(1), good: at(2), extreme: at(5) }
}

export function testThresholds(rule: TestRule, value: number): TestThresholds | null {
  if (rule === 'D20_TABELA') return successThresholds(value)
  if (rule === 'D100_ABAIXO') return percentThresholds(value)
  return null
}

/**
 * Resultado do teste na tabela do RPG Maker pelo número do d20.
 * O 1 é sempre Desastre. O 20 é Crítico quando o personagem consegue ter sucesso
 * (com valor 0 não há sucesso possível: a tabela diz que 1 ponto já dá 5% de chance).
 */
export function testOutcome(natural: number, value: number): TestOutcome {
  if (natural <= 1) return 'DESASTRE'
  const t = successThresholds(value)
  if (t.normal === null || natural < t.normal) return 'FRACASSO'
  if (natural >= 20) return 'CRITICO'
  if (t.extreme !== null && natural >= t.extreme) return 'EXTREMO'
  if (t.good !== null && natural >= t.good) return 'BOM'
  return 'NORMAL'
}

/**
 * Nível de sucesso em qualquer regra.
 * @param natural o dado que valeu (na vantagem/desvantagem, o que ficou; no 2d6, a soma dos dados)
 * @param total   o total da rolagem (dados + valor)
 * @returns `null` quando a regra não decide sozinha (d20 + valor: o Mestre compara com a dificuldade)
 */
export function evaluateTest(rule: TestRule, value: number, natural: number, total: number): TestOutcome | null {
  switch (rule) {
    case 'D20_TABELA':
      return testOutcome(natural, value)
    case 'D20_MAIS_VALOR':
    case 'D20_MODIFICADOR':
      if (natural >= 20) return 'CRITICO'
      if (natural <= 1) return 'DESASTRE'
      return null
    case 'D100_ABAIXO': {
      if (natural >= 100) return 'DESASTRE'
      const t = percentThresholds(value)
      if (t.normal === null || natural > t.normal) return 'FRACASSO'
      if (natural === 1) return 'CRITICO'
      if (t.extreme !== null && natural <= t.extreme) return 'EXTREMO'
      if (t.good !== null && natural <= t.good) return 'BOM'
      return 'NORMAL'
    }
    case 'DADOS_2D6':
      if (total >= 10) return 'SUCESSO'
      if (total >= 7) return 'PARCIAL'
      return 'FRACASSO'
    case 'D20_DADOS_ATRIBUTO':
      return null
  }
}
