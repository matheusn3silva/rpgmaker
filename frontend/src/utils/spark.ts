import type { Archetype, CharacterAttributes, SparkAttribute } from '@/types/character.types'

/**
 * Atributos que podem entrar na Centelha (RPG Maker): os das 3 classes oficiais. Uma classe
 * criada por um usuário escolhe um deles (decisão do autor em 2026-12-12). Espelha
 * `characters/domain/spark-calculator.ts` do backend.
 */
export const SPARK_ATTRIBUTES: SparkAttribute[] = ['constitution', 'dexterity', 'intelligence']

export const SPARK_ATTRIBUTE_LABELS: Record<SparkAttribute, string> = {
  constitution: 'CON',
  dexterity: 'DES',
  intelligence: 'INT',
}

export const SPARK_ATTRIBUTE_NAMES: Record<SparkAttribute, string> = {
  constitution: 'Constituição',
  dexterity: 'Destreza',
  intelligence: 'Inteligência',
}

/** Atributo da Centelha de cada classe oficial. */
export const ARCHETYPE_SPARK_ATTRIBUTE: Record<Archetype, SparkAttribute> = {
  ASHEN: 'constitution',
  SHARD: 'dexterity',
  LUMEN: 'intelligence',
}

export const isSparkAttribute = (value: unknown): value is SparkAttribute =>
  typeof value === 'string' && (SPARK_ATTRIBUTES as string[]).includes(value)

/** Texto da fórmula, ex.: "(CON + POD) ÷ 2". */
export const sparkFormulaLabel = (attribute: SparkAttribute) => `(${SPARK_ATTRIBUTE_LABELS[attribute]} + POD) ÷ 2`

/**
 * Prévia da Centelha na tela de edição: (ATRIBUTO DA CLASSE + POD) / 2, para baixo.
 * O valor oficial é calculado e salvo pelo servidor.
 */
export function calculateSpark(
  attribute: SparkAttribute,
  attributes: Pick<CharacterAttributes, 'constitution' | 'dexterity' | 'intelligence' | 'power'>,
): number {
  const primary = Number(attributes[attribute]) || 0
  const power = Number(attributes.power) || 0
  return Math.floor((primary + power) / 2)
}
