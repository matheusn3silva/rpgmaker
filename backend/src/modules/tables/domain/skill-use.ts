import type { ArchetypeType } from '@prisma/client'
import type { AttributeKey } from '../../characters/domain/attributes'
import { ARCHETYPE_PRIMARY_ATTRIBUTE } from '../../characters/domain/spark-calculator'
import type { TestOutcome } from '../../systems/domain/test-rules'

/**
 * Usar uma habilidade na Mesa (regra PROVISÓRIA, definida a partir do que o sistema
 * RPG Maker já diz; o autor vai conferir):
 *  1. gasta a Centelha da habilidade (gasta mesmo se falhar, como diz o livro);
 *  2. rola um teste do ATRIBUTO DO ARQUÉTIPO (FOR no Ashen, DES no Shard, INT no Lumen,
 *     o mesmo que entra na fórmula da Centelha) pela regra de teste do sistema da mesa;
 *  3. se deu certo e a descrição traz um dado (ex.: "Dano 1d8"), rola esse dano também.
 * Aprimorada (também PROVISÓRIO): gasta ainda a Brasa da habilidade (`emberCost`), mesmo se
 * falhar, como a Centelha; o dano vem do texto do aprimoramento (se ele tiver um dado) ou da
 * descrição.
 */

/** Atributo testado ao usar uma habilidade. */
export function skillTestAttribute(archetype: ArchetypeType): AttributeKey {
  return ARCHETYPE_PRIMARY_ATTRIBUTE[archetype]
}

interface UsableSkill {
  type: string
  sparkCost: number
  emberCost?: number
  upgradeDescription?: string | null
}

/** Motivo para não deixar usar, ou `null` se pode. `spark`/`embers` = Centelha e Brasa atuais da peça. */
export function skillUseError(skill: UsableSkill, spark: number, upgrade = false, embers = 0): string | null {
  if (skill.type === 'PASSIVA') return 'Habilidades passivas valem sempre: não precisam ser usadas'
  if (upgrade && !skill.upgradeDescription?.trim()) return 'Esta habilidade não tem aprimoramento'
  if (skill.sparkCost > spark) return 'Centelha insuficiente'
  if (upgrade && (skill.emberCost ?? 0) > embers) return 'Brasa insuficiente'
  return null
}

/** Dano a rolar: o do aprimoramento (se usado e se tiver dado), senão o da descrição. */
export function skillUseFormula(skill: { description: string; upgradeDescription?: string | null }, upgrade: boolean): string | null {
  const upgraded = upgrade && skill.upgradeDescription ? skillDamageFormula(skill.upgradeDescription) : null
  return upgraded ?? skillDamageFormula(skill.description)
}

/**
 * Primeira rolagem de dados escrita na descrição ("Dano 1d8", "causa 2d6 + 3"), já limpa
 * (`2d6+3`), ou `null` se não houver. Só reconhece dados com número na frente ou soltos
 * (`d8`), nunca no meio de uma palavra.
 */
export function skillDamageFormula(description: string): string | null {
  const match = description.match(/(?<![\p{L}\d])(\d*d\d+)((?:\s*[+-]\s*(?:\d*d\d+|\d+)(?![\p{L}\d]))*)/iu)
  if (!match) return null
  return (match[1] + match[2]).replace(/\s+/g, '').toLowerCase()
}

/** O dano só é rolado quando o teste dá certo (regras sem nível, como d20 + valor: sempre). */
export function damageApplies(outcome: TestOutcome | null): boolean {
  return outcome !== 'FRACASSO' && outcome !== 'DESASTRE'
}
