import type { CharacterAttributes, RPGClass } from '@/types/character.types'

type Archetype = RPGClass['archetype']

/** Atributo principal de cada arquétipo (espelha o SparkCalculator do backend). */
export const ARCHETYPE_PRIMARY_ATTRIBUTE: Record<Archetype, keyof CharacterAttributes> = {
  ASHEN: 'constitution',
  SHARD: 'dexterity',
  LUMEN: 'intelligence',
}

export const SPARK_FORMULA_LABEL: Record<Archetype, string> = {
  ASHEN: '(CON + POD) ÷ 2',
  SHARD: '(DES + POD) ÷ 2',
  LUMEN: '(INT + POD) ÷ 2',
}

/**
 * Prévia da Centelha na tela de edição: (ATRIBUTO DO ARQUÉTIPO + POD) / 2, para baixo.
 * O valor oficial é calculado e salvo pelo servidor.
 */
export function calculateSpark(
  archetype: Archetype,
  attributes: Pick<CharacterAttributes, 'constitution' | 'dexterity' | 'intelligence' | 'power'>,
): number {
  const primary = Number(attributes[ARCHETYPE_PRIMARY_ATTRIBUTE[archetype] as keyof typeof attributes]) || 0
  const power = Number(attributes.power) || 0
  return Math.floor((primary + power) / 2)
}
