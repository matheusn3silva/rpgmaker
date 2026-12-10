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

/**
 * Status calculados que ficam salvos na ficha.
 * Sem arquétipo (sistema que não usa o Arquétipo), não há Centelha nem Brasa.
 */
export function calculatedStatus(archetype: ArchetypeType | null, a: AttributeValues) {
  return {
    vitality: maxVitality(a),
    spark: archetype ? SparkCalculator.calculate(archetype, a) : 0,
    embers: archetype ? maxEmbers(a) : 0,
    soul: soul(a),
    movement: movement(a),
  }
}
