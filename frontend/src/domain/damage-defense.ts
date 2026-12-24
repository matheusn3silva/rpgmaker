/**
 * Tipo do dano e o desconto da Defesa (espelho de `tables/domain/damage-defense.ts`; quem
 * desconta de verdade é o servidor, que conhece a Defesa de criaturas e NPCs).
 *
 * - **Física:** golpes, armas, quedas. **Sobrenatural:** magia, sombras e elementos.
 * - **Ignora:** a Defesa não vale (só no dano à mão; as habilidades são físicas ou sobrenaturais).
 * - A cada 3 pontos de Defesa, 1 de dano a menos; o dano nunca fica negativo. A cura e o dano
 *   por turno dos efeitos não passam pela Defesa.
 */
import { defenseReduction } from './combat-sheet'

export const DAMAGE_TYPES = ['FISICO', 'SOBRENATURAL', 'IGNORA'] as const
export type DamageType = (typeof DAMAGE_TYPES)[number]

export const SKILL_DAMAGE_TYPES = ['FISICO', 'SOBRENATURAL'] as const satisfies readonly DamageType[]
export type SkillDamageType = (typeof SKILL_DAMAGE_TYPES)[number]

export const DEFAULT_DAMAGE_TYPE: DamageType = 'FISICO'
/** As habilidades vêm da Centelha: sem tipo escolhido, o dano delas é sobrenatural. */
export const DEFAULT_SKILL_DAMAGE_TYPE: SkillDamageType = 'SOBRENATURAL'

/** `label`/`short` = o nome na escolha (como a Defesa: "Física"); `damage` = na frase ("Dano físico"). */
export const DAMAGE_TYPE_INFO: Record<DamageType, { label: string; short: string; damage: string; hint: string }> = {
  FISICO: { label: 'Física', short: 'Física', damage: 'Dano físico', hint: 'Golpes, armas e quedas: desconta a Defesa Física' },
  SOBRENATURAL: { label: 'Sobrenatural', short: 'Sobren.', damage: 'Dano sobrenatural', hint: 'Magia, sombras e elementos: desconta a Defesa Sobrenatural' },
  IGNORA: { label: 'Ignora a Defesa', short: 'Ignora', damage: 'Dano que ignora a Defesa', hint: 'O dano entra inteiro, sem Defesa' },
}

export const isSkillDamageType = (value: unknown): value is SkillDamageType => (SKILL_DAMAGE_TYPES as readonly unknown[]).includes(value)

/** O dano que passa pela Defesa (a mesma conta do servidor). */
export function damageAfterDefense(amount: number, defense: number | null): number {
  const total = Math.max(0, Math.round(amount))
  return total - Math.min(total, defenseReduction(defense))
}
