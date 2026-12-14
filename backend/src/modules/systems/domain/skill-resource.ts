/**
 * Recurso gasto pelas habilidades fora do RPG Maker (decisão do autor em 2026-12-12).
 * Centelha e Brasa são do RPG Maker; nos outros sistemas, cada habilidade escolhe um
 * Recurso da ficha do sistema (Mana, Energia, Sanidade…) e quanto gasta dele na mesa.
 * Espelhada em frontend/src/domain/skill-resource.ts.
 */
import { hasPart, readBaseParts, readLifeField } from './base-parts'
import { readSheetFields, type ResourceValue, type SheetField } from './sheet-template'

/** Custo máximo de uma habilidade (igual ao de Centelha). */
export const SKILL_RESOURCE_COST_MAX = 99

type Result<T> = { ok: true; value: T } | { ok: false; error: string }

export interface SkillResourceChoice {
  resourceField: string | null
  resourceCost: number
}

const NONE: SkillResourceChoice = { resourceField: null, resourceCost: 0 }

/**
 * Recursos que uma habilidade pode gastar: os RECURSOs da ficha do sistema, menos o que é a
 * Vida da peça na mesa (a Vida da peça é cuidada pelo dano e pela cura, não pela ficha).
 */
export function skillResourceFields(fields: readonly SheetField[], lifeField: string | null): SheetField[] {
  return fields.filter((f) => f.type === 'RECURSO' && f.id !== lifeField)
}

/**
 * Recursos que as habilidades de um sistema podem gastar, a partir do sistema guardado.
 * `null` = o sistema tem Centelha e Brasa (o Arquétipo, só no RPG Maker): nada de Recurso.
 */
export function systemSkillResources(system: { baseParts: unknown; sheetFields: unknown; lifeField: unknown }): SheetField[] | null {
  const parts = readBaseParts(system.baseParts)
  if (hasPart(parts, 'ARQUETIPO')) return null
  const fields = readSheetFields(system.sheetFields)
  return skillResourceFields(fields, readLifeField(fields, parts, system.lifeField))
}

/**
 * Confere a escolha ao salvar a habilidade. `resources = null`: o sistema usa Centelha e Brasa
 * (RPG Maker), então a habilidade não gasta Recurso. A passiva não é usada na mesa: sem custo.
 * Sem Recurso escolhido, o custo é 0.
 */
export function normalizeSkillResource(
  input: { type: string; resourceField?: string | null; resourceCost?: number | null },
  resources: readonly SheetField[] | null,
): Result<SkillResourceChoice> {
  if (!resources || input.type === 'PASSIVA') return { ok: true, value: NONE }
  const fieldId = input.resourceField?.trim() || null
  if (!fieldId) return { ok: true, value: NONE }
  if (!resources.some((f) => f.id === fieldId)) return { ok: false, error: 'Escolha um Recurso da ficha do sistema' }
  const cost = Math.trunc(Number(input.resourceCost) || 0)
  if (cost < 0 || cost > SKILL_RESOURCE_COST_MAX) {
    return { ok: false, error: `O custo deve ficar entre 0 e ${SKILL_RESOURCE_COST_MAX}` }
  }
  return { ok: true, value: { resourceField: fieldId, resourceCost: cost } }
}

/**
 * O que a habilidade gasta ao ser usada na mesa, ou `null` se não gasta nada (sem Recurso,
 * custo 0, passiva, ou o Recurso saiu da ficha do sistema depois).
 */
export function skillResourceUse(
  skill: { type: string; resourceField: string | null; resourceCost: number },
  resources: readonly SheetField[],
): { field: SheetField; cost: number } | null {
  if (skill.type === 'PASSIVA' || !skill.resourceField || skill.resourceCost <= 0) return null
  const field = resources.find((f) => f.id === skill.resourceField)
  return field ? { field, cost: skill.resourceCost } : null
}

/** Motivo para não deixar usar (falta do Recurso), ou `null`. Recurso sem valor na ficha = 0. */
export function resourceShortage(label: string, cost: number, value: ResourceValue | null): string | null {
  const current = value?.current ?? 0
  return cost > current ? `${label} insuficiente: a habilidade gasta ${cost} e a ficha tem ${current}` : null
}
