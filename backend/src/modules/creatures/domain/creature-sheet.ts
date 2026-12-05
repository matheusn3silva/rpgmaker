/**
 * Fichas do bestiário (regras puras), a partir das fichas do sistema RPG Maker:
 *  - Monstro comum: sem energia, sem habilidades ativas; os ataques já carregam os efeitos.
 *  - Mini-chefe: 1 habilidade com 1 Pulso por combate.
 *  - Chefão / NPC inteligente: 2 a 3 habilidades com 2 a 3 Pulsos por combate; opcionais:
 *    Pulso de Brasa (1–2 usos), Centelha e Brasa (inimigo com alto poder narrativo).
 * Ao trocar o tipo, o que não existe nele é descartado (`normalizeSheet`).
 */
export const CREATURE_KINDS = ['MONSTRO', 'MINI_CHEFE', 'CHEFE'] as const
export type CreatureKind = (typeof CREATURE_KINDS)[number]

export const ABILITY_KINDS = ['PULSO', 'PULSO_BRASA', 'CENTELHA'] as const
export type AbilityKind = (typeof ABILITY_KINDS)[number]

export const SHEET_LIMITS = {
  description: 1000,
  storyRole: 500,
  minStat: 0,
  maxStat: 999,
  attacks: 10,
  attackName: 60,
  attackDamage: 60,
  attackEffect: 300,
  abilityName: 60,
  abilityEffect: 500,
  abilityCost: 99,
  effects: 30,
  effectName: 40,
  effectText: 200,
} as const

/** O que cada tipo de ficha tem. */
export const KIND_RULES: Record<
  CreatureKind,
  { pulses: [number, number]; emberPulses: [number, number]; abilities: Partial<Record<AbilityKind, number>>; storyRole: boolean; energy: boolean }
> = {
  MONSTRO: { pulses: [0, 0], emberPulses: [0, 0], abilities: {}, storyRole: false, energy: false },
  MINI_CHEFE: { pulses: [1, 1], emberPulses: [0, 0], abilities: { PULSO: 1 }, storyRole: false, energy: false },
  CHEFE: { pulses: [2, 3], emberPulses: [0, 2], abilities: { PULSO: 3, PULSO_BRASA: 2, CENTELHA: 5 }, storyRole: true, energy: true },
}

export interface CreatureAttack {
  name: string
  damage: string
  effect: string
}

export interface CreatureAbility {
  kind: AbilityKind
  name: string
  effect: string
  /** Só nas de Centelha: custo em Centelha; aprimoramento com Brasa (custo e efeito). */
  cost?: number
  upgradeCost?: number
  upgrade?: string
}

export interface CreatureEffect {
  name: string
  text: string
}

export interface CreatureSheet {
  kind: CreatureKind
  description: string
  storyRole: string
  defense: number | null
  movement: number | null
  pulses: number
  emberPulses: number
  spark: number | null
  embers: number | null
  attacks: CreatureAttack[]
  abilities: CreatureAbility[]
  effects: CreatureEffect[]
}

const clamp = (value: number, [min, max]: [number, number]) => Math.min(Math.max(value, min), max)

/**
 * Deixa a ficha coerente com o tipo: Pulsos dentro da faixa do tipo, só as habilidades
 * que o tipo tem (até o limite), Papel na história e Centelha/Brasa só no Chefão;
 * linhas sem nome são descartadas.
 */
export function normalizeSheet(sheet: CreatureSheet): CreatureSheet {
  const rules = KIND_RULES[sheet.kind]
  const used: Partial<Record<AbilityKind, number>> = {}
  const abilities = sheet.abilities
    .filter((a) => a.name.trim())
    .filter((a) => {
      // Sem usos de Pulso de Brasa, as habilidades de Pulso de Brasa saem
      const limit = a.kind === 'PULSO_BRASA' && clamp(sheet.emberPulses, rules.emberPulses) === 0 ? 0 : (rules.abilities[a.kind] ?? 0)
      used[a.kind] = (used[a.kind] ?? 0) + 1
      return used[a.kind]! <= limit
    })
    .map((a) =>
      a.kind === 'CENTELHA'
        ? { kind: a.kind, name: a.name.trim(), effect: a.effect.trim(), cost: a.cost ?? 0, upgradeCost: a.upgradeCost ?? 0, upgrade: a.upgrade?.trim() ?? '' }
        : { kind: a.kind, name: a.name.trim(), effect: a.effect.trim() },
    )
  return {
    ...sheet,
    description: sheet.description.trim(),
    storyRole: rules.storyRole ? sheet.storyRole.trim() : '',
    pulses: clamp(sheet.pulses, rules.pulses),
    emberPulses: clamp(sheet.emberPulses, rules.emberPulses),
    spark: rules.energy ? sheet.spark : null,
    embers: rules.energy ? sheet.embers : null,
    attacks: sheet.attacks.filter((a) => a.name.trim()).map((a) => ({ name: a.name.trim(), damage: a.damage.trim(), effect: a.effect.trim() })),
    abilities,
    effects: sheet.effects.filter((e) => e.name.trim()).map((e) => ({ name: e.name.trim(), text: e.text.trim() })),
  }
}

/** Ficha vazia de um tipo (Pulsos no mínimo do tipo). */
export function emptySheet(kind: CreatureKind = 'MONSTRO'): CreatureSheet {
  return normalizeSheet({
    kind,
    description: '',
    storyRole: '',
    defense: null,
    movement: null,
    pulses: KIND_RULES[kind].pulses[0],
    emberPulses: 0,
    spark: null,
    embers: null,
    attacks: [],
    abilities: [],
    effects: [],
  })
}

/** Usos de Pulso gastos na peça, dentro do máximo da criatura. */
export function clampUses(used: number, max: number): number {
  return Math.min(Math.max(Math.round(used), 0), max)
}
