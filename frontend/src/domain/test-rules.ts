/**
 * Testes de perícia e atributo. Cada sistema de RPG escolhe uma regra de teste.
 * Quem rola e decide o resultado é o servidor (`backend/.../systems/domain/test-rules.ts`);
 * aqui ficam os nomes, as explicações e os limites, para mostrar antes de rolar ("precisa de 11+").
 */
export const TEST_RULES = ['D20_TABELA', 'D20_MAIS_VALOR', 'D100_ABAIXO', 'DADOS_2D6', 'D20_MODIFICADOR', 'D20_DADOS_ATRIBUTO'] as const
export type TestRule = (typeof TEST_RULES)[number]

export const DEFAULT_TEST_RULE: TestRule = 'D20_TABELA'

export const TEST_MODES = ['NORMAL', 'VANTAGEM', 'DESVANTAGEM'] as const
export type TestMode = (typeof TEST_MODES)[number]

export const TEST_MODE_LABELS: Record<TestMode, { label: string }> = {
  NORMAL: { label: 'Normal' },
  VANTAGEM: { label: 'Vantagem' },
  DESVANTAGEM: { label: 'Desvantagem' },
}

export interface TestRuleInfo {
  /** Nome curto (lista de escolha). */
  label: string
  /** O dado, para o texto da ficha: "teste (1d20)". */
  dice: string
  /** Como funciona, em uma ou duas frases. */
  description: string
  /** O que cada modo rola. */
  modes: Record<TestMode, string>
}

export const TEST_RULE_INFO: Record<TestRule, TestRuleInfo> = {
  D20_TABELA: {
    label: 'd20 contra a tabela (RPG Maker)',
    dice: '1d20',
    description:
      'Role 1d20. Quanto maior o valor, menor o número que você precisa tirar. Há três níveis de sucesso: Normal, Bom e Extremo. 20 é Sucesso Crítico e 1 é Desastre.',
    modes: { NORMAL: '1d20', VANTAGEM: '2d20, fica o maior', DESVANTAGEM: '2d20, fica o menor' },
  },
  D20_MAIS_VALOR: {
    label: 'd20 + valor contra a dificuldade',
    dice: '1d20 + valor',
    description:
      'Role 1d20 e some o valor. O Mestre compara o total com a dificuldade do desafio. 20 natural é Sucesso Crítico e 1 natural é Desastre.',
    modes: { NORMAL: '1d20 + valor', VANTAGEM: '2d20 (fica o maior) + valor', DESVANTAGEM: '2d20 (fica o menor) + valor' },
  },
  D100_ABAIXO: {
    label: 'd100 abaixo do valor (porcentagem)',
    dice: '1d100',
    description:
      'Role 1d100. Tirar o valor ou menos é sucesso; até a metade é Bom e até um quinto é Extremo. 1 é Sucesso Crítico e 100 é Desastre.',
    modes: { NORMAL: '1d100', VANTAGEM: '2d100, fica o menor', DESVANTAGEM: '2d100, fica o maior' },
  },
  DADOS_2D6: {
    label: '2d6 + valor por faixas',
    dice: '2d6 + valor',
    description: 'Role 2d6 e some o valor. 10 ou mais é sucesso; de 7 a 9, sucesso com um custo; 6 ou menos, fracasso.',
    modes: { NORMAL: '2d6 + valor', VANTAGEM: '3d6 (ficam os 2 maiores) + valor', DESVANTAGEM: '3d6 (ficam os 2 menores) + valor' },
  },
  D20_MODIFICADOR: {
    label: 'd20 + modificador (estilo D&D 5ª edição)',
    dice: '1d20 + modificador',
    description:
      'Role 1d20 e some o modificador do atributo: (valor − 10) ÷ 2, para baixo. Perícias somam o seu valor (o bônus de proficiência) e o modificador do atributo delas. O Mestre compara com a CD. 20 natural é Sucesso Crítico e 1 natural é Desastre.',
    modes: { NORMAL: '1d20 + modificador', VANTAGEM: '2d20 (fica o maior) + modificador', DESVANTAGEM: '2d20 (fica o menor) + modificador' },
  },
  D20_DADOS_ATRIBUTO: {
    label: 'um d20 por ponto do atributo (estilo Ordem Paranormal)',
    dice: 'um d20 por ponto do atributo',
    description:
      'Role um d20 por ponto do atributo e fique com o maior (com 0, role 2d20 e fique com o menor). Perícias rolam os dados do atributo delas e somam o seu valor (o bônus de treino). O Mestre compara com a DT.',
    modes: { NORMAL: 'um d20 por ponto do atributo', VANTAGEM: 'um d20 a mais', DESVANTAGEM: 'um d20 a menos' },
  },
}

/**
 * O que está sendo testado: atributo ou perícia e, na perícia, o valor do atributo dela
 * (`null` = sem atributo). Só as regras D20_MODIFICADOR e D20_DADOS_ATRIBUTO usam.
 */
export interface TestContext {
  kind: 'ATRIBUTO' | 'PERICIA'
  attribute?: number | null
}

/** Modificador da 5ª edição: 10–11 = 0, 14 = +2, 8 = −1 (igual ao servidor). */
export function abilityModifier(score: number): number {
  return Math.floor((Math.trunc(Number(score) || 0) - 10) / 2)
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '')

/** Bônus do D20_MODIFICADOR: o modificador do atributo ou o valor da perícia + o modificador do atributo dela. */
export function modifierBonus(value: number, context: TestContext): number {
  if (context.kind === 'ATRIBUTO') return abilityModifier(value)
  return Math.trunc(Number(value) || 0) + (context.attribute == null ? 0 : abilityModifier(context.attribute))
}

/** Quantos d20 no D20_DADOS_ATRIBUTO (sem vantagem): o atributo, ou o da perícia (sem atributo, 1). */
export function attributeDiceCount(value: number, context: TestContext): number {
  return Math.trunc(Number(context.kind === 'ATRIBUTO' ? value : (context.attribute ?? 1)) || 0)
}

export function isTestRule(value: unknown): value is TestRule {
  return typeof value === 'string' && (TEST_RULES as readonly string[]).includes(value)
}

/** Informações da regra (uma regra desconhecida cai na do RPG Maker). */
export function testRuleInfo(rule: string | null | undefined): TestRuleInfo {
  return TEST_RULE_INFO[isTestRule(rule) ? rule : DEFAULT_TEST_RULE]
}

/** Opções para o `BaseSelect`. */
export function testRuleOptions() {
  return TEST_RULES.map((rule) => ({ value: rule, label: TEST_RULE_INFO[rule].label }))
}

export type TestOutcome = 'CRITICO' | 'EXTREMO' | 'BOM' | 'NORMAL' | 'SUCESSO' | 'PARCIAL' | 'FRACASSO' | 'DESASTRE'

/** Nome e cor (token do tema) de cada resultado. */
export const TEST_OUTCOMES: Record<TestOutcome, { label: string; tone: 'success' | 'info' | 'accent' | 'muted' | 'danger' }> = {
  CRITICO: { label: 'Sucesso Crítico', tone: 'success' },
  EXTREMO: { label: 'Sucesso Extremo', tone: 'success' },
  BOM: { label: 'Sucesso Bom', tone: 'info' },
  NORMAL: { label: 'Sucesso Normal', tone: 'accent' },
  SUCESSO: { label: 'Sucesso', tone: 'success' },
  PARCIAL: { label: 'Sucesso com custo', tone: 'accent' },
  FRACASSO: { label: 'Fracasso', tone: 'muted' },
  DESASTRE: { label: 'Desastre', tone: 'danger' },
}

/** Limites de cada nível. Na tabela d20: número MÍNIMO; no d100: número MÁXIMO. */
export interface TestThresholds {
  normal: number | null
  good: number | null
  extreme: number | null
}

const clamp = (value: number, max: number) => Math.min(Math.max(Math.trunc(Number(value) || 0), 0), max)

/** Tabela d20 do RPG Maker: número mínimo para cada nível (igual ao servidor; `null` = impossível). */
export function successThresholds(value: number): TestThresholds {
  const v = clamp(value, 20)
  const at = (divisor: number) => {
    const minimum = 21 - Math.floor(v / divisor)
    return minimum <= 20 ? minimum : null
  }
  return { normal: at(1), good: at(2), extreme: at(5) }
}

/** d100: até quanto é preciso tirar em cada nível. */
export function percentThresholds(value: number): TestThresholds {
  const v = clamp(value, 100)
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

const NO_SUCCESS = 'Sem pontos: não há sucesso possível'

/** "Normal 11+ · Bom 16+ · Extremo 19+" (o 20 aparece sem "+"). */
export function describeThresholds(t: TestThresholds): string {
  const show = (label: string, n: number | null) => (n === null ? null : `${label} ${n === 20 ? '20' : `${n}+`}`)
  const parts = [show('Normal', t.normal), show('Bom', t.good), show('Extremo', t.extreme)].filter(Boolean)
  return parts.length ? parts.join(' · ') : NO_SUCCESS
}

/** "Normal até 50 · Bom até 25 · Extremo até 10". */
export function describePercent(t: TestThresholds): string {
  const show = (label: string, n: number | null) => (n === null ? null : `${label} até ${n}`)
  const parts = [show('Normal', t.normal), show('Bom', t.good), show('Extremo', t.extreme)].filter(Boolean)
  return parts.length ? parts.join(' · ') : NO_SUCCESS
}

/** O que é preciso tirar com esse valor, na regra do sistema (para a ficha e o chat). */
export function describeTest(rule: string | null | undefined, value: number, context: TestContext = { kind: 'ATRIBUTO' }): string {
  const r = isTestRule(rule) ? rule : DEFAULT_TEST_RULE
  switch (r) {
    case 'D20_MODIFICADOR': {
      const bonus = modifierBonus(value, context)
      return `${bonus ? `Bônus ${signed(bonus)}` : 'Sem bônus'} · o Mestre compara com a CD`
    }
    case 'D20_DADOS_ATRIBUTO': {
      const count = attributeDiceCount(value, context)
      const dice = count === 1 ? '1 dado' : count > 1 ? `${count} dados, fica o maior` : `${2 - count} dados, fica o menor`
      const bonus = context.kind === 'PERICIA' ? signed(Math.trunc(Number(value) || 0)) : ''
      return `${dice}${bonus ? ` · bônus ${bonus}` : ''} · o Mestre compara com a DT`
    }
    case 'D20_TABELA':
      return describeThresholds(successThresholds(value))
    case 'D100_ABAIXO':
      return describePercent(percentThresholds(value))
    case 'D20_MAIS_VALOR':
      return 'O Mestre compara o total com a dificuldade'
    case 'DADOS_2D6':
      return '10+ sucesso · 7 a 9 com custo · 6 ou menos fracasso'
  }
}
