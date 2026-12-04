/**
 * Testes de perícia e de atributo do sistema RPG Maker (PDF "Sistemas Importantes").
 *
 * - O teste é sempre **1d20** (com vantagem: 2d20 e fica o maior; desvantagem: o menor).
 * - O valor da perícia/atributo define o número mínimo no d20 para cada nível de sucesso
 *   (tabela do PDF): Normal = 21 − v; Bom = 21 − ⌊v/2⌋; Extremo = 21 − ⌊v/5⌋.
 *   Acima de 20 o nível é impossível ("x" na tabela). A tabela vai até 20.
 * - 20 natural = Sucesso Crítico; 1 natural = Desastre.
 *
 * Fica isolado aqui porque cada sistema de RPG terá a sua regra (aba Sistemas, no futuro).
 */
export const TEST_MODES = ['NORMAL', 'VANTAGEM', 'DESVANTAGEM'] as const
export type TestMode = (typeof TEST_MODES)[number]

export const TEST_OUTCOMES = ['CRITICO', 'EXTREMO', 'BOM', 'NORMAL', 'FRACASSO', 'DESASTRE'] as const
export type TestOutcome = (typeof TEST_OUTCOMES)[number]

/** Maior valor da tabela do PDF. */
export const TEST_TABLE_MAX = 20

export function testFormula(mode: TestMode): string {
  if (mode === 'VANTAGEM') return '2d20kh1'
  if (mode === 'DESVANTAGEM') return '2d20kl1'
  return '1d20'
}

/** Número mínimo no d20 para cada nível (`null` = impossível com esse valor). */
export interface TestThresholds {
  normal: number | null
  good: number | null
  extreme: number | null
}

export function successThresholds(value: number): TestThresholds {
  const v = Math.min(Math.max(Math.trunc(value), 0), TEST_TABLE_MAX)
  const at = (divisor: number) => {
    const minimum = 21 - Math.floor(v / divisor)
    return minimum <= 20 ? minimum : null
  }
  return { normal: at(1), good: at(2), extreme: at(5) }
}

/**
 * Resultado do teste pelo número do d20 (o que ficou, na vantagem/desvantagem).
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
