/**
 * Parte de combate das fichas do RPG Maker (PDFs de 2026-12-24: Monstros, Mini-Chefes,
 * Chefões/Inteligentes, NPCs Secundários e Importantes), usada pelo bestiário e pelos NPCs.
 * Espelha `backend/src/modules/creatures/domain/combat-sheet.ts`.
 *
 * - Defesa Física e Defesa Sobrenatural: a cada 3 pontos, 1 de dano a menos daquele tipo.
 * - Valor de Acerto: o padrão dos ataques e habilidades; a linha só tem "Acerto" próprio se for
 *   mais certeira ou mais selvagem.
 * - Habilidade de Pulso: custa Pulsos e pode ter o aprimoramento com Pulso de Brasa (um reforço
 *   usado junto, não uma habilidade separada).
 */
import type { CombatAttack, PulseAbility } from '@/types/creature.types'

export const COMBAT_LIMITS = {
  maxStat: 999,
  attacks: 10,
  attackName: 60,
  attackDamage: 60,
  attackEffect: 300,
  abilities: 3,
  abilityName: 60,
  abilityEffect: 500,
} as const

/** A cada 3 pontos de Defesa, 1 de dano a menos (arredonda para baixo). */
export const DEFENSE_PER_POINT = 3

/** As explicações das fichas (os textos dos PDFs), para o (i) dos formulários. */
export const COMBAT_HINTS = {
  hitValue:
    'Valor de Acerto: usado por padrão em qualquer ataque ou habilidade que exija rolar para acertar. Só escreva um Acerto diferente na linha de um ataque ou habilidade se ele for claramente mais certeiro ou mais selvagem que o padrão.',
  defense:
    'Defesa (redução de dano): a cada 3 pontos de Defesa, reduz 1 ponto do dano sofrido daquele tipo (arredonda para baixo). A Defesa Física reduz dano de ataques físicos e mundanos; a Defesa Sobrenatural, dano mágico, sombrio e elemental (fogo, veneno, raio…). Jogadores não têm esse sistema: é exclusivo de monstros e NPCs.',
  pulseHit: 'Só preencha o Acerto se a habilidade envolver atacar alguém (efeito automático não precisa).',
  emberPulse:
    'Pulso de Brasa não é uma habilidade separada: é um aprimoramento opcional usado junto com uma Habilidade de Pulso, como o jogador usando Brasa para reforçar uma habilidade. Preencha o aprimoramento só nas habilidades que tiverem essa opção (o custo varia por habilidade).',
} as const

/** Regras das Habilidades de Pulso de uma ficha (as mesmas do servidor). */
export interface PulseRules {
  /** Quantas habilidades cabem (0 = a ficha não tem). */
  max: number
  /** Usos de Pulso por combate: o custo não passa disso. */
  pulses: number
  /** Usos de Pulso de Brasa (0 = sem aprimoramento). */
  emberPulses: number
  /** A ficha escolhe o custo (Chefão e NPC Importante); senão, custa 1. */
  costs: boolean
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** Quanto dano a Defesa tira de cada golpe daquele tipo. */
export function defenseReduction(defense: number | null): number {
  return defense === null ? 0 : Math.floor(Math.max(defense, 0) / DEFENSE_PER_POINT)
}

/** "Defesa Física 9 (−3 de dano)". */
export function defenseLabel(label: string, defense: number): string {
  const less = defenseReduction(defense)
  return less ? `${label} ${defense} (−${less} de dano)` : `${label} ${defense}`
}

/** O Acerto de um ataque ou habilidade: o próprio ou o Valor de Acerto da ficha. */
export function hitOf(own: number | null, hitValue: number | null): number | null {
  return own ?? hitValue
}

export function newAttack(): CombatAttack {
  return { name: '', hit: null, damage: '', effect: '' }
}

export function newPulseAbility(): PulseAbility {
  return { name: '', hit: null, effect: '', cost: 1, upgradeCost: 0, upgrade: '' }
}

/** "1 Pulso" / "2 Pulsos". */
export const pulsesLabel = (n: number) => (n === 1 ? '1 Pulso' : `${n} Pulsos`)
/** "1 Pulso de Brasa" / "2 Pulsos de Brasa". */
export const emberPulsesLabel = (n: number) => (n === 1 ? '1 Pulso de Brasa' : `${n} Pulsos de Brasa`)

/** Ataques limpos para enviar; `keepBlank` (formulário) mantém as linhas ainda sem nome. */
export function cleanAttacks(list: CombatAttack[], keepBlank = false): CombatAttack[] {
  const trimmed = list.map((a) => ({ name: a.name.trim(), hit: a.hit, damage: a.damage.trim(), effect: a.effect.trim() }))
  return keepBlank ? list : trimmed.filter((a) => a.name)
}

/**
 * Habilidades de Pulso coerentes com a ficha (as regras do servidor): até o máximo, custo entre 1 e
 * os Pulsos (ou 1), aprimoramento só com Pulso de Brasa. `keepBlank`: no formulário, mantém as
 * linhas sem nome e não mexe no texto.
 */
export function cleanPulseAbilities(list: PulseAbility[], rules: PulseRules, keepBlank = false): PulseAbility[] {
  if (rules.max <= 0 || rules.pulses <= 0) return []
  const named = keepBlank ? list : list.filter((a) => a.name.trim())
  return named.slice(0, rules.max).map((a) => {
    const upgrade = keepBlank ? a.upgrade : a.upgrade.trim()
    const upgraded = rules.emberPulses > 0 && (keepBlank || upgrade !== '')
    return {
      name: keepBlank ? a.name : a.name.trim(),
      hit: a.hit,
      effect: keepBlank ? a.effect : a.effect.trim(),
      cost: rules.costs ? clamp(Math.round(Number(a.cost)) || 1, 1, rules.pulses) : 1,
      upgradeCost: upgraded && upgrade.trim() ? clamp(Math.round(Number(a.upgradeCost)) || 1, 1, rules.emberPulses) : 0,
      upgrade: upgraded ? upgrade : '',
    }
  })
}

/** Usos de Pulso da peça neste combate. */
export interface PulseCounter {
  used: number
  max: number
}

/**
 * Por que a habilidade não pode ser usada agora na mesa (ou `null`): faltam Pulsos para o custo
 * ou, ao aprimorar, Pulsos de Brasa.
 */
export function pulseUseProblem(
  ability: Pick<PulseAbility, 'cost' | 'upgradeCost' | 'upgrade'>,
  counters: { pulses: PulseCounter | null; emberPulses: PulseCounter | null },
  upgrade = false,
): string | null {
  const { pulses, emberPulses } = counters
  if (!pulses || pulses.max - pulses.used < ability.cost) return 'Sem Pulsos suficientes neste combate'
  if (!upgrade) return null
  if (!ability.upgrade.trim() || ability.upgradeCost <= 0) return 'Esta habilidade não tem aprimoramento'
  if (!emberPulses || emberPulses.max - emberPulses.used < ability.upgradeCost) return 'Sem Pulsos de Brasa suficientes neste combate'
  return null
}

/** O que o chat mostra: "Grito (2 Pulsos + 1 Pulso de Brasa)". */
export function pulseUseLabel(ability: Pick<PulseAbility, 'name' | 'cost' | 'upgradeCost'>, upgrade = false): string {
  const cost = pulsesLabel(ability.cost) + (upgrade ? ` + ${emberPulsesLabel(ability.upgradeCost)}` : '')
  return `${ability.name} (${cost})`
}

/** Número digitado num campo opcional (Acerto…): vazio ou inválido = `null`; senão, de 0 a 999. */
export function statInput(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null
  const n = Math.round(Number(value))
  return Number.isFinite(n) ? clamp(n, 0, COMBAT_LIMITS.maxStat) : null
}
