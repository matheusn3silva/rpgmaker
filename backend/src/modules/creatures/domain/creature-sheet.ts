import { normalizeAttacks, normalizePulseAbilities, statOf, type CombatAttack, type PulseAbility } from './combat-sheet'

/**
 * Fichas do bestiário (regras puras), iguais às fichas do sistema RPG Maker (PDFs de 2026-12-24):
 *  - Monstro comum: sem energia, sem habilidades ativas; os ataques já carregam os efeitos.
 *  - Mini-chefe: 1 Habilidade de Pulso, com 1 Pulso por combate.
 *  - Chefão / Inteligente: 2 a 3 Habilidades de Pulso, com 2 a 3 Pulsos por combate; cada uma diz
 *    quantos Pulsos custa e pode ter o aprimoramento com Pulso de Brasa (1–2 usos, opcional).
 *    Só ele tem Papel na história e Notas do Mestre.
 * Todas: Vitalidade, Defesa Física, Defesa Sobrenatural, Movimento, Valor de Acerto, ataques e
 * efeitos especiais (`combat-sheet.ts`). Ao trocar o tipo, o que não existe nele é descartado.
 */
export const CREATURE_KINDS = ['MONSTRO', 'MINI_CHEFE', 'CHEFE'] as const
export type CreatureKind = (typeof CREATURE_KINDS)[number]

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
  abilityCost: 3,
  abilities: 3,
  effects: 30,
  effectName: 40,
  effectText: 200,
} as const

/** O que cada tipo de ficha tem. */
export const KIND_RULES: Record<
  CreatureKind,
  { pulses: [number, number]; emberPulses: [number, number]; abilities: number; abilityCost: boolean; storyRole: boolean; notes: boolean }
> = {
  MONSTRO: { pulses: [0, 0], emberPulses: [0, 0], abilities: 0, abilityCost: false, storyRole: false, notes: false },
  MINI_CHEFE: { pulses: [1, 1], emberPulses: [0, 0], abilities: 1, abilityCost: false, storyRole: false, notes: false },
  CHEFE: { pulses: [2, 3], emberPulses: [0, 2], abilities: 3, abilityCost: true, storyRole: true, notes: true },
}

export type CreatureAttack = CombatAttack
export type CreatureAbility = PulseAbility

export interface CreatureEffect {
  name: string
  text: string
}

export interface CreatureSheet {
  kind: CreatureKind
  description: string
  storyRole: string
  physicalDefense: number | null
  supernaturalDefense: number | null
  movement: number | null
  /** Valor de Acerto: o padrão dos ataques e habilidades que rolam para acertar. */
  hitValue: number | null
  pulses: number
  emberPulses: number
  attacks: CreatureAttack[]
  abilities: CreatureAbility[]
  effects: CreatureEffect[]
}

const clamp = (value: number, [min, max]: [number, number]) => Math.min(Math.max(Math.round(Number(value)) || 0, min), max)

/**
 * Deixa a ficha coerente com o tipo: Pulsos dentro da faixa do tipo, só as habilidades que o tipo
 * tem (com o custo e o aprimoramento que ele permite), Papel na história só no Chefão; linhas sem
 * nome são descartadas. Lê também as listas no formato antigo (`normalizePulseAbilities`).
 */
export function normalizeSheet(sheet: CreatureSheet): CreatureSheet {
  const rules = KIND_RULES[sheet.kind]
  const pulses = clamp(sheet.pulses, rules.pulses)
  const emberPulses = clamp(sheet.emberPulses, rules.emberPulses)
  return {
    kind: sheet.kind,
    description: sheet.description.trim(),
    storyRole: rules.storyRole ? sheet.storyRole.trim() : '',
    physicalDefense: statOf(sheet.physicalDefense),
    supernaturalDefense: statOf(sheet.supernaturalDefense),
    movement: statOf(sheet.movement),
    hitValue: statOf(sheet.hitValue),
    pulses,
    emberPulses,
    attacks: normalizeAttacks(sheet.attacks),
    abilities: normalizePulseAbilities(sheet.abilities, { max: rules.abilities, pulses, emberPulses, costs: rules.abilityCost }),
    effects: (Array.isArray(sheet.effects) ? sheet.effects : [])
      .filter((e) => e && typeof e.name === 'string' && e.name.trim())
      .map((e) => ({ name: e.name.trim(), text: (e.text ?? '').trim() })),
  }
}

/** Notas do Mestre: só o Chefão tem (decisão do autor em 2026-12-24, como nos PDFs). */
export function notesFor(kind: CreatureKind, notes: string): string {
  return KIND_RULES[kind].notes ? notes : ''
}

/** Ficha vazia de um tipo (Pulsos no mínimo do tipo). */
export function emptySheet(kind: CreatureKind = 'MONSTRO'): CreatureSheet {
  return normalizeSheet({
    kind,
    description: '',
    storyRole: '',
    physicalDefense: null,
    supernaturalDefense: null,
    movement: null,
    hitValue: null,
    pulses: KIND_RULES[kind].pulses[0],
    emberPulses: 0,
    attacks: [],
    abilities: [],
    effects: [],
  })
}

/** Usos de Pulso gastos na peça, dentro do máximo da criatura. */
export function clampUses(used: number, max: number): number {
  return Math.min(Math.max(Math.round(used), 0), max)
}
