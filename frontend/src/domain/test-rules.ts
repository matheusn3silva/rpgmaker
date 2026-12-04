/**
 * Testes de perícia e atributo do sistema RPG Maker (PDF "Sistemas Importantes").
 * Quem rola e decide o resultado é o servidor (`backend/.../tables/domain/test-rules.ts`);
 * aqui ficam os nomes e a tabela, para mostrar antes de rolar ("precisa de 11+").
 */
export const TEST_MODES = ['NORMAL', 'VANTAGEM', 'DESVANTAGEM'] as const
export type TestMode = (typeof TEST_MODES)[number]

export const TEST_MODE_LABELS: Record<TestMode, { label: string; hint: string }> = {
  NORMAL: { label: 'Normal', hint: '1d20' },
  VANTAGEM: { label: 'Vantagem', hint: '2d20, fica o maior' },
  DESVANTAGEM: { label: 'Desvantagem', hint: '2d20, fica o menor' },
}

export type TestOutcome = 'CRITICO' | 'EXTREMO' | 'BOM' | 'NORMAL' | 'FRACASSO' | 'DESASTRE'

/** Nome e cor (token do tema) de cada resultado. */
export const TEST_OUTCOMES: Record<TestOutcome, { label: string; tone: 'success' | 'info' | 'accent' | 'muted' | 'danger' }> = {
  CRITICO: { label: 'Sucesso Crítico', tone: 'success' },
  EXTREMO: { label: 'Sucesso Extremo', tone: 'success' },
  BOM: { label: 'Sucesso Bom', tone: 'info' },
  NORMAL: { label: 'Sucesso Normal', tone: 'accent' },
  FRACASSO: { label: 'Fracasso', tone: 'muted' },
  DESASTRE: { label: 'Desastre', tone: 'danger' },
}

export interface TestThresholds {
  normal: number | null
  good: number | null
  extreme: number | null
}

/** Número mínimo no d20 para cada nível (igual ao servidor; `null` = impossível). */
export function successThresholds(value: number): TestThresholds {
  const v = Math.min(Math.max(Math.trunc(Number(value) || 0), 0), 20)
  const at = (divisor: number) => {
    const minimum = 21 - Math.floor(v / divisor)
    return minimum <= 20 ? minimum : null
  }
  return { normal: at(1), good: at(2), extreme: at(5) }
}

/** "Normal 11+ · Bom 16+ · Extremo 19+" (o 20 aparece sem "+"). */
export function describeThresholds(t: TestThresholds): string {
  const show = (label: string, n: number | null) => (n === null ? null : `${label} ${n === 20 ? '20' : `${n}+`}`)
  const parts = [show('Normal', t.normal), show('Bom', t.good), show('Extremo', t.extreme)].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'Sem pontos: não há sucesso possível'
}
