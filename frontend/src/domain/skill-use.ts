import type { SheetSkill } from '@/types/play.types'
import type { BoardToken } from '@/types/table.types'

/**
 * Pode usar a habilidade agora? Espelha `skillUseError` do backend
 * (tables/domain/skill-use.ts; regra PROVISÓRIA): devolve o motivo, ou `null` se pode.
 * Aprimorada = gasta também a Brasa (`emberCost`) e usa o dano do aprimoramento.
 */
export function skillUseProblem(
  skill: Pick<SheetSkill, 'type' | 'sparkCost' | 'emberCost' | 'upgradeDescription'>,
  token: Pick<BoardToken, 'spark' | 'embers'>,
  upgrade = false,
): string | null {
  if (skill.type === 'PASSIVA') return 'Habilidades passivas valem sempre: não precisam ser usadas'
  if (upgrade && !canUpgrade(skill)) return 'Esta habilidade não tem aprimoramento'
  if (skill.sparkCost > (token.spark ?? 0)) return 'Centelha insuficiente'
  if (upgrade && skill.emberCost > (token.embers ?? 0)) return 'Brasa insuficiente'
  return null
}

/** A habilidade tem um aprimoramento (texto) para usar com Brasa. */
export function canUpgrade(skill: Pick<SheetSkill, 'type' | 'upgradeDescription'>): boolean {
  return skill.type !== 'PASSIVA' && Boolean(skill.upgradeDescription?.trim())
}
