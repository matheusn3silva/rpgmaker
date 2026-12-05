/**
 * Bestiário: criaturas que o Mestre salva para usar de novo (regras puras).
 * Os limites espelham `backend/src/modules/creatures/domain/creature-rules.ts`.
 */
import type { Creature, CreatureInput } from '@/types/creature.types'

export const CREATURE_LIMITS = { name: 50, notes: 5000, minHp: 1, maxHp: 9999, perUser: 200 } as const

export type CreatureFormErrors = Partial<Record<keyof CreatureInput, string>>

export function emptyCreatureForm(): CreatureInput {
  return { name: '', maxHp: 10, notes: '' }
}

export function creatureToForm(creature: Creature): CreatureInput {
  return { name: creature.name, maxHp: creature.maxHp, notes: creature.notes }
}

/** Vida digitada → inteiro dentro dos limites (vazio ou inválido = 1). */
export function clampHp(value: unknown): number {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return CREATURE_LIMITS.minHp
  return Math.min(Math.max(n, CREATURE_LIMITS.minHp), CREATURE_LIMITS.maxHp)
}

export function validateCreatureForm(form: CreatureInput): CreatureFormErrors {
  const errors: CreatureFormErrors = {}
  const name = form.name.trim()
  if (!name) errors.name = 'Dê um nome à criatura.'
  else if (name.length > CREATURE_LIMITS.name) errors.name = `O nome pode ter até ${CREATURE_LIMITS.name} caracteres.`
  const hp = Number(form.maxHp)
  if (!Number.isInteger(hp) || hp < CREATURE_LIMITS.minHp || hp > CREATURE_LIMITS.maxHp) {
    errors.maxHp = `A Vida vai de ${CREATURE_LIMITS.minHp} a ${CREATURE_LIMITS.maxHp}.`
  }
  if (form.notes.length > CREATURE_LIMITS.notes) errors.notes = `As anotações podem ter até ${CREATURE_LIMITS.notes} caracteres.`
  return errors
}

export function creaturePayload(form: CreatureInput): CreatureInput {
  return { name: form.name.trim(), maxHp: Number(form.maxHp), notes: form.notes.trim() }
}

/** Sem acento e em minúsculas, para buscar "aranha" e achar "Aranha Gigante". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

/** Busca pelo nome (e pelas anotações: "veneno" acha a aranha). */
export function searchCreatures<T extends Pick<Creature, 'name' | 'notes'>>(list: T[], query: string): T[] {
  const q = fold(query)
  if (!q) return list
  return list.filter((c) => fold(c.name).includes(q) || fold(c.notes).includes(q))
}

/** Primeira linha de conteúdo das anotações (pula os títulos), sem Markdown, para o cartão da lista. */
export function notesPreview(notes: string, max = 120): string {
  const line = notes
    .split('\n')
    .filter((l) => l.trim())
    // Títulos ("## Ataques") só entram se não houver outra linha
    .sort((a, b) => Number(a.trim().startsWith('#')) - Number(b.trim().startsWith('#')))
    .map((l) => l.replace(/^[#>\-*\s]+/, '').replace(/[*_`]/g, '').trim())
    .find(Boolean)
  if (!line) return ''
  return line.length > max ? `${line.slice(0, max - 1).trimEnd()}…` : line
}
