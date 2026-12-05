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
 */

/** Atributo testado ao usar uma habilidade. */
export function skillTestAttribute(archetype: ArchetypeType): AttributeKey {
  return ARCHETYPE_PRIMARY_ATTRIBUTE[archetype]
}

/** Motivo para não deixar usar, ou `null` se pode. `spark` = Centelha atual da peça. */
export function skillUseError(skill: { type: string; sparkCost: number }, spark: number): string | null {
  if (skill.type === 'PASSIVA') return 'Habilidades passivas valem sempre: não precisam ser usadas'
  if (skill.sparkCost > spark) return 'Centelha insuficiente'
  return null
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
