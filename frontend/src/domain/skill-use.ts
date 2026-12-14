import type { SheetSkill, TableSheet } from '@/types/play.types'
import type { BoardToken } from '@/types/table.types'
import { resourceUseProblem } from './skill-resource'

/**
 * Pode usar a habilidade agora? Espelha `skillUseError` do backend
 * (tables/domain/skill-use.ts): devolve o motivo, ou `null` se pode.
 * Aprimorada = gasta também a Brasa (`emberCost`) e usa o dano do aprimoramento.
 * Peça sem Centelha (`spark` nulo: ficha de um sistema que não é o RPG Maker): não há aprimoramento
 * e a habilidade gasta o Recurso da ficha que escolheu (se houver); com a `sheet` da peça, confere
 * se ele basta.
 */
export function skillUseProblem(
  skill: Pick<SheetSkill, 'type' | 'sparkCost' | 'emberCost' | 'upgradeDescription'> & Partial<Pick<SheetSkill, 'resourceField' | 'resourceCost'>>,
  token: Pick<BoardToken, 'spark' | 'embers'>,
  upgrade = false,
  sheet?: Pick<TableSheet, 'systemSheet' | 'baseParts'> | null,
): string | null {
  if (skill.type === 'PASSIVA') return 'Habilidades passivas valem sempre: não precisam ser usadas'
  if (token.spark === null) return upgrade ? 'Este sistema não tem aprimoramento com Brasa' : resourceUseProblem(skill, sheet?.systemSheet, sheet?.baseParts)
  if (upgrade && !canUpgrade(skill)) return 'Esta habilidade não tem aprimoramento'
  if (skill.sparkCost > token.spark) return 'Centelha insuficiente'
  if (upgrade && skill.emberCost > (token.embers ?? 0)) return 'Brasa insuficiente'
  return null
}

/** A habilidade tem um aprimoramento (texto) para usar com Brasa. */
export function canUpgrade(skill: Pick<SheetSkill, 'type' | 'upgradeDescription'>): boolean {
  return skill.type !== 'PASSIVA' && Boolean(skill.upgradeDescription?.trim())
}
