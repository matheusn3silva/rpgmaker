/**
 * Vida, Centelha, Brasa, Alma e Movimento (decisão do autor, 2026-12-12): o app calcula na
 * CRIAÇÃO da ficha; depois o jogador edita à mão (e o Mestre, na ficha aberta na mesa).
 * Mudar os atributos não recalcula mais. Espelha `resolveStatus` do backend
 * (`characters/domain/derived-stats.ts`).
 */
import type { CharacterAttributes, SparkAttribute } from '@/types/character.types'
import { calculateSpark } from '@/utils/spark'
import { maxEmbers, maxVitality, movement, soul } from './derived-stats'

export const EDITABLE_STATUS_KEYS = ['vitality', 'spark', 'embers', 'soul', 'movement'] as const
export type EditableStatusKey = (typeof EDITABLE_STATUS_KEYS)[number]
export type EditableStatus = Record<EditableStatusKey, number>

/** Maior valor aceito (igual ao backend). */
export const MAX_STATUS_VALUE = 9999

export const STATUS_LABELS: Record<EditableStatusKey, string> = {
  vitality: 'Vida',
  spark: 'Centelha',
  embers: 'Brasa',
  soul: 'Alma',
  movement: 'Movimento',
}

/** Centelha e Brasa só existem com arquétipo. */
export const needsArchetype = (key: EditableStatusKey) => key === 'spark' || key === 'embers'

/**
 * O cálculo pelos atributos (o mesmo que o servidor faz na criação). `sparkAttribute` = atributo
 * da Centelha da classe (RPG Maker); sem ele (sem classe ou outro sistema): Centelha e Brasa 0.
 */
export function calculatedStatus(sparkAttribute: SparkAttribute | null, a: CharacterAttributes): EditableStatus {
  return {
    vitality: maxVitality(a),
    spark: sparkAttribute ? calculateSpark(sparkAttribute, a) : 0,
    embers: sparkAttribute ? maxEmbers(a) : 0,
    soul: soul(a),
    movement: movement(a),
  }
}

/** Número inteiro entre 0 e o máximo (campo vazio = 0). */
export function clampStatus(value: unknown): number {
  const n = Math.trunc(Number(value))
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), MAX_STATUS_VALUE) : 0
}

/** Lê os status salvos de uma ficha (ausentes = 0). */
export function statusFrom(source: Partial<Record<EditableStatusKey, number | null>> | null | undefined): EditableStatus {
  return Object.fromEntries(EDITABLE_STATUS_KEYS.map((key) => [key, clampStatus(source?.[key] ?? 0)])) as EditableStatus
}

/**
 * Só os valores que mudaram, entre 0 e o máximo (para a ficha na mesa). Chaves que a ficha não tem
 * (`null` em `before`) ficam de fora. Devolve `null` se nada mudou.
 */
export function statusChanges(
  before: Partial<Record<EditableStatusKey, number | null>>,
  after: Partial<Record<EditableStatusKey, number | string | null>>,
): Partial<EditableStatus> | null {
  const change: Partial<EditableStatus> = {}
  for (const key of EDITABLE_STATUS_KEYS) {
    const old = before[key]
    if (old === null || old === undefined || after[key] === undefined || after[key] === null) continue
    const value = clampStatus(after[key])
    if (value !== old) change[key] = value
  }
  return Object.keys(change).length ? change : null
}
