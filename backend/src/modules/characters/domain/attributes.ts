/** Os 7 atributos do sistema. */
export interface AttributeValues {
  strength: number // FOR
  dexterity: number // DES
  constitution: number // CON
  intelligence: number // INT
  education: number // EDU
  presence: number // PRE
  power: number // POD
}

export const ATTRIBUTE_KEYS: readonly (keyof AttributeValues)[] = [
  'strength',
  'dexterity',
  'constitution',
  'intelligence',
  'education',
  'presence',
  'power',
]

/** Valor inicial de todo atributo (mesmo default do banco). */
export const DEFAULT_ATTRIBUTE_VALUE = 10

/** Status editáveis manualmente (a Centelha é calculada, ver SparkCalculator). */
export interface ManualStatusValues {
  vitality: number
  embers: number
  soul: number
  initiative: number
  movement: number
}

export const DEFAULT_STATUS: ManualStatusValues = {
  vitality: 20,
  embers: 1,
  soul: 0,
  initiative: 0,
  movement: 1,
}
