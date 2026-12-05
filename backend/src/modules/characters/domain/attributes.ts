/** Os 8 atributos do sistema (PDF "Atributos"). */
export interface AttributeValues {
  strength: number // FOR
  dexterity: number // DES
  constitution: number // CON
  intelligence: number // INT
  education: number // EDU
  presence: number // PRE
  size: number // TAM (altura e peso num número só)
  power: number // POD
}

export type AttributeKey = keyof AttributeValues

export const ATTRIBUTE_KEYS: readonly AttributeKey[] = [
  'strength',
  'dexterity',
  'constitution',
  'intelligence',
  'education',
  'presence',
  'size',
  'power',
]

/** Nome de cada atributo, para mensagens (ex.: "Teste de Força" no chat). */
export const ATTRIBUTE_LABELS: Record<AttributeKey, string> = {
  strength: 'Força',
  dexterity: 'Destreza',
  constitution: 'Constituição',
  intelligence: 'Inteligência',
  education: 'Educação',
  presence: 'Presença',
  size: 'Tamanho',
  power: 'Poder',
}

/** Valor inicial de todo atributo (mesmo default do banco). */
export const DEFAULT_ATTRIBUTE_VALUE = 10

/**
 * Status digitados pelo jogador. Vida, Centelha, Alma e Movimento são
 * calculados a partir dos atributos (ver `derived-stats.ts`).
 */
export interface ManualStatusValues {
  embers: number
  initiative: number
}

export const DEFAULT_STATUS: ManualStatusValues = {
  embers: 1,
  initiative: 0,
}
