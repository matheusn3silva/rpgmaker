/**
 * Tipos de habilidade (pedido do autor em 2026-12-12): Ativa (ação), Ativa (movimento),
 * Ativa (reação), Ativa (ação bônus) e Passiva. A passiva vale sempre: na mesa não é "usada".
 * A ordem é a das opções na tela.
 */
export const SKILL_TYPES = ['ATIVA_ACAO', 'ATIVA_MOVIMENTO', 'ATIVA_REACAO', 'ATIVA_BONUS', 'PASSIVA'] as const
export type SkillTypeKey = (typeof SKILL_TYPES)[number]

/** Tipo de uma habilidade nova quando nenhum é escolhido (era o único antes). */
export const DEFAULT_SKILL_TYPE: SkillTypeKey = 'ATIVA_ACAO'

export function isSkillType(value: unknown): value is SkillTypeKey {
  return SKILL_TYPES.includes(value as SkillTypeKey)
}
