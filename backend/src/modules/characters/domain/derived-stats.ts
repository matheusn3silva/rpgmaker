import type { AttributeValues } from './attributes'
import { SparkCalculator, type SparkAttribute } from './spark-calculator'

/**
 * Valores que saem dos atributos (PDF "Atributos" do sistema RPG Maker).
 * Desde 2026-12-12 o cálculo vale só na CRIAÇÃO da ficha; depois o jogador (e o Mestre, na mesa)
 * edita Vida, Centelha, Brasa, Alma e Movimento à mão (`resolveStatus`). O frontend tem uma cópia
 * (`frontend/src/domain/derived-stats.ts`) para a prévia e o "Usar o cálculo", que precisa ficar igual.
 */

/** Vida (PV) = (CON + TAM) / 2, arredondando para baixo. */
export function maxVitality(a: Pick<AttributeValues, 'constitution' | 'size'>): number {
  return Math.floor((a.constitution + a.size) / 2)
}

/**
 * Movimento (metros por turno):
 * FOR e DES menores que TAM → 7; FOR e DES maiores que TAM → 9; qualquer outro caso → 8.
 */
export function movement(a: Pick<AttributeValues, 'strength' | 'dexterity' | 'size'>): number {
  if (a.strength > a.size && a.dexterity > a.size) return 9
  if (a.strength < a.size && a.dexterity < a.size) return 7
  return 8
}

/** Alma = POD × 12 (definido pelo autor). */
export const SOUL_PER_POWER = 12

export function soul(a: Pick<AttributeValues, 'power'>): number {
  return a.power * SOUL_PER_POWER
}

/** Brasa (máxima) = POD ÷ 2, arredondando para baixo (definido pelo autor em 2026-12-10). */
export function maxEmbers(a: Pick<AttributeValues, 'power'>): number {
  return Math.floor(a.power / 2)
}

export interface DamageBonus {
  /** Somado ao dano corpo a corpo: `-2`, `-1`, `+1d4`, `+2d6`… `null` = nenhum. */
  damageBonus: string | null
}

/**
 * Tabela de FOR + TAM (até 104). O "Corpo" que saía da mesma tabela foi tirado em 2026-12-10:
 * nenhuma regra do sistema o usa.
 */
const DAMAGE_TABLE: readonly { max: number; damageBonus: string | null }[] = [
  { max: 12, damageBonus: '-2' },
  { max: 16, damageBonus: '-1' },
  { max: 24, damageBonus: null },
  { max: 32, damageBonus: '+1d4' },
  { max: 40, damageBonus: '+1d6' },
  { max: 56, damageBonus: '+2d6' },
  { max: 72, damageBonus: '+3d6' },
  { max: 88, damageBonus: '+4d6' },
  { max: 104, damageBonus: '+5d6' },
]

/** Acima de 104: +1d6 a cada 16 pontos (ou parte deles). */
export function damageBonus(a: Pick<AttributeValues, 'strength' | 'size'>): DamageBonus {
  const total = a.strength + a.size
  const row = DAMAGE_TABLE.find((r) => total <= r.max)
  if (row) return { damageBonus: row.damageBonus }
  const extra = Math.ceil((total - 104) / 16)
  return { damageBonus: `+${5 + extra}d6` }
}

/** Status que o app calcula na criação e que depois são editados à mão. */
export const EDITABLE_STATUS_KEYS = ['vitality', 'spark', 'embers', 'soul', 'movement'] as const
export type EditableStatusKey = (typeof EDITABLE_STATUS_KEYS)[number]
export type EditableStatus = Record<EditableStatusKey, number>
/** Maior valor aceito num status editado. */
export const MAX_STATUS_VALUE = 9999

/**
 * Status calculados pelos atributos (usados na criação da ficha).
 * `sparkAttribute` = atributo da Centelha da classe (RPG Maker). Sem ele (sem classe, ou sistema
 * sem Centelha), não há Centelha nem Brasa.
 */
export function calculatedStatus(sparkAttribute: SparkAttribute | null, a: AttributeValues): EditableStatus {
  return {
    vitality: maxVitality(a),
    spark: sparkAttribute ? SparkCalculator.calculate(sparkAttribute, a) : 0,
    embers: sparkAttribute ? maxEmbers(a) : 0,
    soul: soul(a),
    movement: movement(a),
  }
}

/**
 * Status que serão salvos (decisão do autor, 2026-12-12: "o cálculo vale apenas na criação da ficha;
 * após isso, editar sem o cálculo"). Cada valor enviado vence; o que não veio fica com `base`
 * (na criação, o cálculo; na edição, o valor atual). Os valores ficam entre 0 e `MAX_STATUS_VALUE`.
 * Sem arquétipo não há Centelha nem Brasa (ficam 0).
 */
export function resolveStatus(
  sent: Partial<Record<EditableStatusKey, number | null | undefined>>,
  base: EditableStatus,
  hasArchetype: boolean,
): EditableStatus {
  const pick = (key: EditableStatusKey) => {
    const value = sent[key]
    const chosen = typeof value === 'number' && Number.isFinite(value) ? value : base[key]
    return Math.min(Math.max(Math.trunc(chosen), 0), MAX_STATUS_VALUE)
  }
  return {
    vitality: pick('vitality'),
    spark: hasArchetype ? pick('spark') : 0,
    embers: hasArchetype ? pick('embers') : 0,
    soul: pick('soul'),
    movement: pick('movement'),
  }
}
