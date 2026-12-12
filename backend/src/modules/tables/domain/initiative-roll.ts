/**
 * Teste de iniciativa (decisão do autor em 2026-12-12): cada combatente testa o atributo de
 * iniciativa do sistema (no RPG Maker, a DES) e a fila sai do resultado.
 *
 * - Tabela do RPG Maker (d20): Crítico > Extremo > Bom > Normal > Fracasso > Desastre;
 *   empate no nível, o maior dado primeiro;
 * - d100 (rola para baixo): a mesma ordem dos níveis; empate, o MENOR dado primeiro;
 * - regras sem níveis (d20 + valor, d20 + modificador, dados por atributo, 2d6): o maior
 *   total primeiro; empate, o maior dado;
 * - sistema sem atributo de iniciativa: cada um rola 1d20 e vale o dado.
 *
 * Se ainda empatar, a fila desempata pela DES (`initiative.ts`).
 */
import { evaluateTest, testFormula, testThresholds, type TestMode, type TestOutcome, type TestRule } from '../../systems/domain/test-rules'

/** O teste de iniciativa de uma peça (o que a fila mostra). */
export interface InitiativeRoll {
  /** O dado que valeu (na vantagem/desvantagem, o que ficou; no 2d6, a soma). */
  natural: number
  /** Dados + valor. */
  total: number
  /** Nível do teste (`null` = a regra não tem níveis, ou o sistema não tem atributo de iniciativa). */
  outcome: TestOutcome | null
}

/** Ordem dos níveis (maior = age antes). */
const LEVEL: Record<TestOutcome, number> = { DESASTRE: 0, FRACASSO: 1, PARCIAL: 2, NORMAL: 3, SUCESSO: 3, BOM: 4, EXTREMO: 5, CRITICO: 6 }

/** Passo entre um nível (ou um total) e o próximo: maior que qualquer dado (d100). */
const STEP = 1000

/**
 * Fórmula do teste. `value = null`: o sistema não tem atributo de iniciativa, rola 1d20
 * (vantagem e desvantagem: 2d20, fica o maior/menor).
 */
export function initiativeFormula(rule: TestRule, mode: TestMode, value: number | null): string {
  if (value === null) return mode === 'VANTAGEM' ? '2d20kh1' : mode === 'DESVANTAGEM' ? '2d20kl1' : '1d20'
  return testFormula(rule, mode, value, { kind: 'ATRIBUTO' })
}

/** Resultado do teste já rolado (`value = null`: sem atributo, só o dado). */
export function initiativeRoll(rule: TestRule, value: number | null, natural: number, total: number): InitiativeRoll {
  return { natural, total, outcome: value === null ? null : evaluateTest(rule, value, natural, total) }
}

/** Número que ordena a fila (maior age antes). */
export function initiativeScore(rule: TestRule, roll: InitiativeRoll): number {
  // Sem atributo (ou sem nível): o total; empate, o dado
  if (roll.outcome === null || (rule !== 'D20_TABELA' && rule !== 'D100_ABAIXO')) return roll.total * STEP + roll.natural
  const level = LEVEL[roll.outcome] * STEP
  return rule === 'D100_ABAIXO' ? level + (STEP - roll.natural) : level + roll.natural
}

/**
 * O teste como o chat mostra (o mesmo formato dos testes de atributo da ficha).
 * Sem atributo de iniciativa não há teste: a mensagem fica só com a rolagem.
 */
export function initiativeTest(rule: TestRule, attribute: string, value: number, mode: TestMode, roll: InitiativeRoll, effects?: string[]) {
  return {
    kind: 'ATRIBUTO' as const,
    name: `Iniciativa (${attribute})`,
    value,
    mode,
    ...(effects?.length ? { effects } : {}),
    rule,
    natural: roll.natural,
    outcome: roll.outcome,
    thresholds: testThresholds(rule, value),
  }
}
