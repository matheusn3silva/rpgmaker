import type { AttributeValues } from './attributes'

/**
 * Atributos que podem entrar na Centelha (RPG Maker). Os mesmos das 3 classes oficiais:
 * Ashen usa a CON, Shard a DES e Lumen a INT. Uma classe criada por um usuário escolhe
 * um deles (decisão do autor em 2026-12-12).
 */
export const SPARK_ATTRIBUTES = ['constitution', 'dexterity', 'intelligence'] as const
export type SparkAttribute = (typeof SPARK_ATTRIBUTES)[number]

export const SPARK_ATTRIBUTE_LABELS: Record<SparkAttribute, string> = {
  constitution: 'CON',
  dexterity: 'DES',
  intelligence: 'INT',
}

export const isSparkAttribute = (value: unknown): value is SparkAttribute =>
  typeof value === 'string' && (SPARK_ATTRIBUTES as readonly string[]).includes(value)

/** Atributo da Centelha guardado na classe (fora da lista = nenhum). */
export const readSparkAttribute = (value: unknown): SparkAttribute | null => (isSparkAttribute(value) ? value : null)

/** Texto da fórmula, ex.: "(CON + POD) ÷ 2". */
export const sparkFormulaLabel = (attribute: SparkAttribute) => `(${SPARK_ATTRIBUTE_LABELS[attribute]} + POD) ÷ 2`

/**
 * Regra de jogo: Pontos de Centelha = (ATRIBUTO DA CLASSE + POD) / 2, arredondado para baixo.
 * Calculada na criação da ficha; depois o jogador edita à mão.
 */
export class SparkCalculator {
  static calculate(attribute: SparkAttribute, attributes: AttributeValues): number {
    return Math.floor((attributes[attribute] + attributes.power) / 2)
  }
}
