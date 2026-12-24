import { defenseReduction } from '../../creatures/domain/combat-sheet'

/**
 * Desconto da Defesa no dano (fichas do RPG Maker, PDFs de 2026-12-24; pedido do autor em
 * 2026-12-24: "faça o desconto automático da Defesa no dano").
 *
 * - A cada 3 pontos de Defesa, 1 de dano a menos daquele tipo (arredonda para baixo); o dano
 *   nunca fica negativo (um golpe fraco contra muita Defesa entra como 0).
 * - **Física:** golpes, armas, quedas (o dano físico e mundano). **Sobrenatural:** magia, sombras e
 *   elementos (fogo, veneno, raio…). **Ignora:** o Mestre decide que a Defesa não vale (dano
 *   "verdadeiro"); só na aba Combate.
 * - Só criaturas do bestiário e NPCs têm Defesa: personagens de jogador e criaturas avulsas
 *   recebem o dano inteiro. A cura não muda, e o dano por turno dos efeitos também não (o número
 *   do efeito já foi escolhido por quem o pôs; decisão do autor).
 * - A Defesa desconta antes do escudo: o que sobra passa pelo escudo e depois pela Vida.
 */

export const DAMAGE_TYPES = ['FISICO', 'SOBRENATURAL', 'IGNORA'] as const
export type DamageType = (typeof DAMAGE_TYPES)[number]

/** O tipo do dano das habilidades com alvos (o Ignora fica só com o Mestre, na aba Combate). */
export const SKILL_DAMAGE_TYPES = ['FISICO', 'SOBRENATURAL'] as const satisfies readonly DamageType[]
export type SkillDamageType = (typeof SKILL_DAMAGE_TYPES)[number]

/** Sem tipo no pedido: o dano é físico (o padrão da tela). */
export const DEFAULT_DAMAGE_TYPE: DamageType = 'FISICO'
/** As habilidades vêm da Centelha: sem tipo escolhido, o dano delas é sobrenatural. */
export const DEFAULT_SKILL_DAMAGE_TYPE: SkillDamageType = 'SOBRENATURAL'

/** As duas Defesas da peça (`null` = não tem). */
export interface Defenses {
  physical: number | null
  supernatural: number | null
}

export const NO_DEFENSES: Defenses = { physical: null, supernatural: null }

/** A Defesa que vale contra o tipo do dano (`null` = nenhuma). */
export function defenseAgainst(defenses: Defenses, type: DamageType): number | null {
  if (type === 'FISICO') return defenses.physical
  if (type === 'SOBRENATURAL') return defenses.supernatural
  return null
}

/** O dano que passa pela Defesa: `amount` (o que entra) e `blocked` (o que a Defesa segurou). */
export function damageAfterDefense(amount: number, defenses: Defenses, type: DamageType): { amount: number; blocked: number } {
  const total = Math.max(0, Math.round(amount))
  const blocked = Math.min(total, defenseReduction(defenseAgainst(defenses, type) ?? 0))
  return { amount: total - blocked, blocked }
}

export const isDamageType = (value: unknown): value is DamageType => (DAMAGE_TYPES as readonly unknown[]).includes(value)
export const isSkillDamageType = (value: unknown): value is SkillDamageType => (SKILL_DAMAGE_TYPES as readonly unknown[]).includes(value)
