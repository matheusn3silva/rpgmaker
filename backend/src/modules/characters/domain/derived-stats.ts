import type { ArchetypeType } from '@prisma/client'
import type { AttributeValues } from './attributes'
import { SparkCalculator } from './spark-calculator'

/**
 * Valores que saem dos atributos (PDF "Atributos" do sistema RPG Maker).
 * O servidor recalcula em toda criação/edição; o frontend tem uma cópia
 * (`frontend/src/domain/derived-stats.ts`) só para a prévia, que precisa ficar igual.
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

export interface DamageBonus {
  /** Somado ao dano corpo a corpo: `-2`, `-1`, `+1d4`, `+2d6`… `null` = nenhum. */
  damageBonus: string | null
  /** Corpo: usado em manobras de luta e perseguições. */
  build: number
}

/** Tabela de FOR + TAM (até 104). */
const DAMAGE_TABLE: readonly { max: number; damageBonus: string | null; build: number }[] = [
  { max: 12, damageBonus: '-2', build: -2 },
  { max: 16, damageBonus: '-1', build: -1 },
  { max: 24, damageBonus: null, build: 0 },
  { max: 32, damageBonus: '+1d4', build: 1 },
  { max: 40, damageBonus: '+1d6', build: 2 },
  { max: 56, damageBonus: '+2d6', build: 3 },
  { max: 72, damageBonus: '+3d6', build: 4 },
  { max: 88, damageBonus: '+4d6', build: 5 },
  { max: 104, damageBonus: '+5d6', build: 6 },
]

/** Acima de 104: +1d6 e +1 de Corpo a cada 16 pontos (ou parte deles). */
export function damageBonus(a: Pick<AttributeValues, 'strength' | 'size'>): DamageBonus {
  const total = a.strength + a.size
  const row = DAMAGE_TABLE.find((r) => total <= r.max)
  if (row) return { damageBonus: row.damageBonus, build: row.build }
  const extra = Math.ceil((total - 104) / 16)
  return { damageBonus: `+${5 + extra}d6`, build: 6 + extra }
}

/** Status calculados que ficam salvos na ficha. */
/** Sem arquétipo (sistema que não usa o Arquétipo), não há Centelha. */
export function calculatedStatus(archetype: ArchetypeType | null, a: AttributeValues) {
  return {
    vitality: maxVitality(a),
    spark: archetype ? SparkCalculator.calculate(archetype, a) : 0,
    soul: soul(a),
    movement: movement(a),
  }
}
