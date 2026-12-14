/**
 * Recurso gasto pelas habilidades fora do RPG Maker (decisão do autor em 2026-12-12).
 * Centelha e Brasa são do RPG Maker; nos outros sistemas, cada habilidade escolhe um Recurso da
 * ficha do sistema (Mana, Energia…) e quanto gasta dele na mesa.
 * Espelha `backend/src/modules/systems/domain/skill-resource.ts`.
 */
import type { BasePart, SheetField, SystemSheet } from '@/types/system.types'
import { hasPart, resourceValue, validLifeField } from './system-sheet'

/** Custo máximo (igual ao de Centelha). */
export const SKILL_RESOURCE_COST_MAX = 99

export interface SkillResourceOption {
  id: string
  label: string
}

interface ResourceSkill {
  type?: string
  resourceField?: string | null
  resourceCost?: number
}

/**
 * Recursos que as habilidades do sistema podem gastar: os RECURSOs da ficha, menos o que é a
 * Vida da peça na mesa. No RPG Maker (com o Arquétipo) as habilidades usam Centelha: nenhum.
 */
export function skillResources(
  fields: readonly SheetField[] | undefined,
  parts: readonly BasePart[],
  lifeField: string | null | undefined,
): SkillResourceOption[] {
  if (hasPart(parts, 'ARQUETIPO') || !fields) return []
  const life = validLifeField(fields, parts, lifeField ?? null)
  return fields
    .filter((f) => f.type === 'RECURSO' && !!f.id && f.id !== life && !!f.label.trim())
    .map((f) => ({ id: f.id!, label: f.label.trim() }))
}

/**
 * O que a habilidade gasta, para mostrar ("3 Mana"), ou `null` se não gasta nada (sem Recurso,
 * custo 0, passiva, ou o Recurso saiu da ficha do sistema).
 */
export function skillResourceCost(skill: ResourceSkill, resources: readonly SkillResourceOption[]): (SkillResourceOption & { cost: number }) | null {
  if (skill.type === 'PASSIVA' || !skill.resourceField || !skill.resourceCost || skill.resourceCost <= 0) return null
  const resource = resources.find((r) => r.id === skill.resourceField)
  return resource ? { ...resource, cost: skill.resourceCost } : null
}

/** Texto curto do custo: "3 Mana". */
export const resourceCostLabel = (cost: { cost: number; label: string }) => `${cost.cost} ${cost.label}`

/**
 * Pode pagar o Recurso agora? Mesma mensagem do servidor. `sheet` = a ficha do sistema da peça
 * (sem ela, não há como conferir: o servidor confere).
 */
export function resourceUseProblem(skill: ResourceSkill, sheet: SystemSheet | undefined, parts: readonly BasePart[] = []): string | null {
  if (!sheet) return null
  const cost = skillResourceCost(skill, skillResources(sheet.fields, parts, sheet.lifeField))
  if (!cost) return null
  const current = resourceValue(sheet.values, cost.id).current
  return cost.cost > current ? `${cost.label} insuficiente: a habilidade gasta ${cost.cost} e a ficha tem ${current}` : null
}

/** Recurso a salvar: só nos sistemas com Recursos, em habilidades ativas, com um Recurso escolhido. */
export function skillResourcePayload(skill: ResourceSkill, resources: readonly SkillResourceOption[]): { resourceField: string | null; resourceCost: number } {
  const field = skill.type !== 'PASSIVA' && resources.some((r) => r.id === skill.resourceField) ? skill.resourceField! : null
  if (!field) return { resourceField: null, resourceCost: 0 }
  const cost = Math.min(Math.max(Math.trunc(Number(skill.resourceCost) || 0), 0), SKILL_RESOURCE_COST_MAX)
  return { resourceField: field, resourceCost: cost }
}
