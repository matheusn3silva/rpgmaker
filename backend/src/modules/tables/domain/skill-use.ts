/**
 * Usar uma habilidade na Mesa. Regra do livro (texto da Centelha, 2026-12-10): "Habilidades não
 * têm chance de erro, apenas podem ser anuladas por outras habilidades ou resistência do oponente".
 *  1. gasta a Centelha da habilidade;
 *  2. NÃO há teste: se a descrição traz um dado (ex.: "Dano 1d8"), o dano é rolado direto.
 *     Anular (outra habilidade, resistência do alvo) fica com o Mestre.
 * Aprimorada: gasta ainda a Brasa da habilidade (`emberCost`); o dano vem do texto do
 * aprimoramento (se ele tiver um dado) ou da descrição.
 *
 * Até 2026-12-10 havia um teste do atributo do arquétipo, e o dano só saía se ele desse certo.
 * As mensagens antigas do chat ainda guardam esse teste (`roll.test`).
 */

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
