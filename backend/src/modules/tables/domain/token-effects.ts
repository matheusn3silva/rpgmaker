import type { TestMode } from '../../systems/domain/test-rules'

/**
 * Combate na Mesa (regras puras): escudo, dano/cura e efeitos (buffs/debuffs) da peça.
 *
 * - **Escudo:** pontos que absorvem o dano antes da Vida. Não tem máximo próprio e não volta com a cura.
 * - **Efeito:** marca com nome, tipo (bom/ruim), um ícone opcional e modificadores opcionais:
 *   Vida máxima ±, Centelha máxima ± e vantagem/desvantagem nos testes.
 *   Os máximos da peça já somam os modificadores (nunca abaixo de 0).
 * - **Testes:** a vantagem e a desvantagem dos efeitos se juntam à escolhida na hora;
 *   havendo as duas, uma anula a outra (teste normal).
 * - **Por turno** (na batalha): dano (negativo) ou cura (positivo) no **início do turno do alvo**
 *   (regra do autor). A **duração** conta os turnos do alvo: o efeito acaba no **fim** do último
 *   (`null` = até alguém tirar).
 * - **Perde a vez** (`skipTurn`, pedido do autor em 2026-12-14): na batalha, a peça pula o turno
 *   enquanto o efeito durar. O dano/cura por turno age antes, e o turno pulado conta na duração.
 */

export const EFFECT_KINDS = ['BUFF', 'DEBUFF'] as const
export type EffectKind = (typeof EFFECT_KINDS)[number]

/** Efeito sobre os testes da peça (`null` = nenhum). */
export const EFFECT_TESTS = ['VANTAGEM', 'DESVANTAGEM'] as const
export type EffectTest = (typeof EFFECT_TESTS)[number]

/**
 * Ícones dos efeitos (decisão do autor em 2026-12-13: os efeitos aparecem como ícones).
 * O frontend desenha cada um; aqui só a lista do que pode ser guardado (`null` = sem ícone,
 * a bolinha mostra a inicial do nome).
 */
export const EFFECT_ICONS = [
  'poison',
  'bleed',
  'burn',
  'freeze',
  'stun',
  'blind',
  'fear',
  'prone',
  'weak',
  'curse',
  'blessed',
  'focus',
  'strong',
  'protected',
  'regen',
  'invisible',
  'haste',
  'inspired',
] as const
export type EffectIcon = (typeof EFFECT_ICONS)[number]

export const EFFECT_LIMITS = {
  /** Efeitos ao mesmo tempo na mesma peça. */
  perToken: 12,
  name: 30,
  /** Modificador de Vida/Centelha máxima, para cada lado. */
  modifier: 999,
  /** Escudo e dano/cura de uma vez. */
  amount: 9999,
  /** Dano/cura por turno, para cada lado. */
  perTurn: 999,
  /** Duração máxima, em turnos do alvo. */
  turns: 99,
} as const

export interface TokenEffect {
  id: string
  name: string
  kind: EffectKind
  /** Ícone (`null` = a inicial do nome). */
  icon: EffectIcon | null
  /** Soma na Vida máxima (pode ser negativo). */
  maxHp: number
  /** Soma na Centelha máxima (pode ser negativo; criaturas não têm Centelha). */
  maxSpark: number
  test: EffectTest | null
  /** No início de cada turno do alvo: negativo = dano (o escudo absorve primeiro), positivo = cura. */
  perTurn: number
  /** Turnos do alvo que ainda faltam (`null` = até alguém tirar). */
  turns: number | null
  /** Na batalha, a peça perde a vez (pula o turno) enquanto o efeito durar. */
  skipTurn: boolean
}

export type EffectInput = Omit<TokenEffect, 'id' | 'icon' | 'perTurn' | 'turns' | 'skipTurn'> &
  Partial<Pick<TokenEffect, 'icon' | 'perTurn' | 'turns' | 'skipTurn'>>

const isEffectIcon = (value: unknown): value is EffectIcon => (EFFECT_ICONS as readonly unknown[]).includes(value)

const clampInt = (value: unknown, min: number, max: number) => {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : 0
  return Math.min(Math.max(n, min), max)
}

/** Efeito no formato guardado: nome aparado e números dentro dos limites. */
export function normalizeEffect(id: string, input: EffectInput): TokenEffect {
  return {
    id,
    name: input.name.trim().slice(0, EFFECT_LIMITS.name),
    kind: input.kind === 'BUFF' ? 'BUFF' : 'DEBUFF',
    icon: isEffectIcon(input.icon) ? input.icon : null,
    maxHp: clampInt(input.maxHp, -EFFECT_LIMITS.modifier, EFFECT_LIMITS.modifier),
    maxSpark: clampInt(input.maxSpark, -EFFECT_LIMITS.modifier, EFFECT_LIMITS.modifier),
    test: input.test === 'VANTAGEM' || input.test === 'DESVANTAGEM' ? input.test : null,
    perTurn: clampInt(input.perTurn, -EFFECT_LIMITS.perTurn, EFFECT_LIMITS.perTurn),
    turns: typeof input.turns === 'number' && Number.isFinite(input.turns) ? clampInt(input.turns, 1, EFFECT_LIMITS.turns) : null,
    skipTurn: input.skipTurn === true,
  }
}

/** O efeito que faz a peça perder a vez (o primeiro), ou `null`. */
export function skipTurnEffect(effects: Pick<TokenEffect, 'name' | 'skipTurn'>[]): string | null {
  return effects.find((e) => e.skipTurn)?.name ?? null
}

/** Lê os efeitos do banco (JSON), descartando o que não tiver id e nome. */
export function readEffects(json: unknown): TokenEffect[] {
  if (!Array.isArray(json)) return []
  return json
    .filter((e): e is Record<string, unknown> => !!e && typeof e === 'object' && typeof e.id === 'string' && typeof e.name === 'string' && e.name.trim() !== '')
    .slice(0, EFFECT_LIMITS.perToken)
    .map((e) => normalizeEffect(e.id as string, e as unknown as EffectInput))
}

/** Soma dos modificadores de Vida e Centelha máximas. */
export function effectModifiers(effects: TokenEffect[]): { maxHp: number; maxSpark: number } {
  return effects.reduce((sum, e) => ({ maxHp: sum.maxHp + e.maxHp, maxSpark: sum.maxSpark + e.maxSpark }), { maxHp: 0, maxSpark: 0 })
}

/** Máximo com os efeitos (nunca negativo). */
export function modifiedMax(base: number, modifier: number): number {
  return Math.max(base + modifier, 0)
}

/**
 * Valor atual guardado depois que o máximo mudou por um efeito. `null` (cheio) continua cheio.
 * Se o máximo sobe, o atual sobe junto (ganhou Vida extra); se desce, só não passa do novo máximo.
 */
export function storedAfterMaxChange(stored: number | null, oldMax: number, newMax: number): number | null {
  if (stored === null) return null
  const current = Math.min(Math.max(stored, 0), Math.max(oldMax, 0))
  const raised = newMax > oldMax ? current + (newMax - oldMax) : current
  return Math.min(raised, Math.max(newMax, 0))
}

/** Dano: o escudo absorve primeiro, o resto sai da Vida (nunca abaixo de 0). */
export function applyDamage(state: { hp: number; shield: number }, amount: number) {
  const damage = Math.max(Math.round(amount), 0)
  const absorbed = Math.min(Math.max(state.shield, 0), damage)
  const hp = Math.max(state.hp - (damage - absorbed), 0)
  return { hp, shield: Math.max(state.shield, 0) - absorbed, absorbed, lost: state.hp - hp }
}

/** Cura: devolve Vida até o máximo (o escudo não volta com a cura). */
export function applyHealing(hp: number, maxHp: number, amount: number): number {
  return Math.min(hp + Math.max(Math.round(amount), 0), Math.max(maxHp, 0))
}

/**
 * Tipo de teste com os efeitos: a vantagem e a desvantagem (escolhida na hora ou de um efeito)
 * se juntam; havendo as duas, o teste é normal.
 */
export function testModeWithEffects(requested: TestMode, effects: Pick<TokenEffect, 'test'>[]): TestMode {
  const advantage = requested === 'VANTAGEM' || effects.some((e) => e.test === 'VANTAGEM')
  const disadvantage = requested === 'DESVANTAGEM' || effects.some((e) => e.test === 'DESVANTAGEM')
  if (advantage && disadvantage) return 'NORMAL'
  if (advantage) return 'VANTAGEM'
  if (disadvantage) return 'DESVANTAGEM'
  return 'NORMAL'
}

/** Nomes dos efeitos que mexem nos testes (para mostrar no chat por que o teste mudou). */
export function testEffectNames(effects: Pick<TokenEffect, 'test' | 'name'>[]): string[] {
  return effects.filter((e) => e.test !== null).map((e) => e.name)
}

/** O que um efeito por turno fez no início do turno (para o chat). */
export interface TurnTick {
  name: string
  /** Negativo = dano, positivo = cura. */
  amount: number
}

/**
 * Início do turno do alvo: aplica, em ordem, o dano/cura por turno dos efeitos.
 * O dano passa primeiro pelo escudo; a cura não passa do máximo. Peça morta não sofre nada.
 */
export function startOfTurn(state: { hp: number; shield: number; maxHp: number; dead: boolean }, effects: TokenEffect[]) {
  let { hp, shield } = state
  const ticks: TurnTick[] = []
  if (state.dead) return { hp, shield, ticks }
  for (const effect of effects) {
    if (!effect.perTurn) continue
    if (effect.perTurn < 0) ({ hp, shield } = applyDamage({ hp, shield }, -effect.perTurn))
    else hp = applyHealing(hp, state.maxHp, effect.perTurn)
    ticks.push({ name: effect.name, amount: effect.perTurn })
  }
  return { hp, shield, ticks }
}

/** Fim do turno do alvo: os efeitos com duração perdem um turno; os que chegam a 0 acabam. */
export function endOfTurn(effects: TokenEffect[]): { effects: TokenEffect[]; expired: string[] } {
  const expired: string[] = []
  const left: TokenEffect[] = []
  for (const effect of effects) {
    if (effect.turns === null) left.push(effect)
    else if (effect.turns > 1) left.push({ ...effect, turns: effect.turns - 1 })
    else expired.push(effect.name)
  }
  return { effects: left, expired }
}

/** Texto do chat para o que os efeitos fizeram no início do turno ("Iris: Sangrando, 2 de dano."). */
export function tickMessage(name: string, ticks: TurnTick[], showAmounts: boolean): string | null {
  if (!ticks.length) return null
  const parts = ticks.map((t) => (showAmounts ? `${t.name}, ${Math.abs(t.amount)} de ${t.amount < 0 ? 'dano' : 'cura'}` : t.name))
  return `${name}: ${parts.join('; ')}.`.slice(0, 500)
}
