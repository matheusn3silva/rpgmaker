/**
 * Parte de combate das fichas do RPG Maker (PDFs de 2026-12-24: Monstros, Mini-Chefes,
 * Chefões/Inteligentes, NPCs Secundários e NPCs Importantes), usada pelo bestiário e pelos NPCs:
 *
 * - **Defesa Física** e **Defesa Sobrenatural** (redução de dano): a cada 3 pontos de Defesa, reduz
 *   1 ponto do dano sofrido daquele tipo (arredonda para baixo). A Física reduz dano físico/mundano;
 *   a Sobrenatural, mágico, sombrio e elemental. Só monstros e NPCs têm.
 * - **Valor de Acerto**: o padrão de qualquer ataque ou habilidade que role para acertar. Um ataque
 *   (ou uma Habilidade de Pulso) só tem o próprio "Acerto" se for mais certeiro ou mais selvagem.
 * - **Habilidade de Pulso**: custa Pulsos (o Chefão e o NPC Importante dizem quantos; no Mini-chefe é
 *   1) e pode ter o **Aprimoramento com Pulso de Brasa**: não é uma habilidade separada, é um reforço
 *   opcional usado junto, com custo em Pulso de Brasa e um efeito próprio.
 */

export const COMBAT_LIMITS = {
  maxStat: 999,
  attacks: 10,
  attackName: 60,
  attackDamage: 60,
  attackEffect: 300,
  abilityName: 60,
  abilityEffect: 500,
} as const

/** A cada 3 pontos de Defesa, 1 de dano a menos (arredonda para baixo). */
export const DEFENSE_PER_POINT = 3

export interface CombatAttack {
  name: string
  /** Acerto próprio (`null` = usa o Valor de Acerto da ficha). */
  hit: number | null
  /** Texto livre; se for uma fórmula (`1d8+2`), dá para rolar na mesa. */
  damage: string
  effect: string
}

export interface PulseAbility {
  name: string
  /** Acerto, só se a habilidade ataca alguém (`null` = efeito automático ou o Valor de Acerto). */
  hit: number | null
  effect: string
  /** Pulsos gastos por uso (no Mini-chefe, sempre 1). */
  cost: number
  /** Aprimoramento com Pulso de Brasa: custo (0 = não tem) e efeito. */
  upgradeCost: number
  upgrade: string
}

/** Regras das Habilidades de Pulso de uma ficha. */
export interface PulseRules {
  /** Quantas habilidades cabem (0 = a ficha não tem). */
  max: number
  /** Usos de Pulso por combate: o custo de uma habilidade não passa disso. */
  pulses: number
  /** Usos de Pulso de Brasa por combate (0 = sem aprimoramento). */
  emberPulses: number
  /** A ficha escolhe o custo de cada habilidade (Chefão e NPC Importante); senão, custa 1. */
  costs: boolean
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const cut = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** Número da ficha (Defesa, Movimento, Acerto…): inteiro de 0 a 999, ou `null` (em branco). */
export function statOf(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? clamp(Math.round(value), 0, COMBAT_LIMITS.maxStat) : null
}

/** Quanto dano a Defesa tira de cada golpe daquele tipo. */
export function defenseReduction(defense: number | null): number {
  return defense === null ? 0 : Math.floor(Math.max(defense, 0) / DEFENSE_PER_POINT)
}

/** Ataques: sem linhas sem nome, textos cortados, até o limite. */
export function normalizeAttacks(list: unknown): CombatAttack[] {
  if (!Array.isArray(list)) return []
  return list
    .filter(isRecord)
    .map((a) => ({
      name: cut(a.name, COMBAT_LIMITS.attackName),
      hit: statOf(a.hit),
      damage: cut(a.damage, COMBAT_LIMITS.attackDamage),
      effect: cut(a.effect, COMBAT_LIMITS.attackEffect),
    }))
    .filter((a) => a.name)
    .slice(0, COMBAT_LIMITS.attacks)
}

/**
 * Habilidades de Pulso coerentes com a ficha: até o máximo, custo entre 1 e os Pulsos (ou 1),
 * aprimoramento só com Pulso de Brasa (custo entre 1 e os usos).
 *
 * Lê também o formato antigo do bestiário (até 2026-12-24), em que cada habilidade tinha um
 * `kind`: as de Centelha saem (o Chefão não tem mais Centelha nem Brasa, decisão do autor) e
 * cada uma "de Pulso de Brasa" vira o aprimoramento da habilidade de Pulso na mesma ordem.
 */
export function normalizePulseAbilities(list: unknown, rules: PulseRules): PulseAbility[] {
  if (rules.max <= 0 || rules.pulses <= 0 || !Array.isArray(list)) return []
  const items = list.filter(isRecord)
  const legacyUpgrades = items.filter((a) => a.kind === 'PULSO_BRASA')
  const abilities = items
    .filter((a) => a.kind === undefined || a.kind === 'PULSO')
    .map((a) => {
      // Formato antigo: a habilidade de Pulso de Brasa vira o aprimoramento desta
      const legacy = a.kind === 'PULSO' && !cut(a.upgrade, 1) ? legacyUpgrades.shift() : undefined
      const upgrade = legacy ? [cut(legacy.name, COMBAT_LIMITS.abilityName), cut(legacy.effect, COMBAT_LIMITS.abilityEffect)].filter(Boolean).join(': ') : a.upgrade
      return {
        name: cut(a.name, COMBAT_LIMITS.abilityName),
        hit: statOf(a.hit),
        effect: cut(a.effect, COMBAT_LIMITS.abilityEffect),
        cost: rules.costs ? clamp(Math.round(Number(a.cost)) || 1, 1, rules.pulses) : 1,
        upgradeText: cut(upgrade, COMBAT_LIMITS.abilityEffect),
        upgradeCost: legacy ? 1 : Math.round(Number(a.upgradeCost)) || 1,
      }
    })
    .filter((a) => a.name)
    .slice(0, rules.max)
  return abilities.map(({ upgradeText, upgradeCost, ...a }) => {
    const upgraded = rules.emberPulses > 0 && upgradeText !== ''
    return { ...a, upgradeCost: upgraded ? clamp(upgradeCost, 1, rules.emberPulses) : 0, upgrade: upgraded ? upgradeText : '' }
  })
}
