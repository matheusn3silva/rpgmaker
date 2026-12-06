/**
 * Mundos (puro, sem Vue): formulário, grupos da lista, escolha do mundo da mesa e
 * filtro das mesas por mundo. Os limites são os do servidor (worlds/domain/world-policy.ts).
 */
import type { TableWorld, WorldInput, WorldSummary } from '@/types/world.types'

export const WORLD_LIMITS = { name: 60, description: 300, lore: 20_000 } as const

export type WorldFormErrors = Partial<Record<keyof WorldInput, string>>

export function emptyWorldForm(): WorldInput {
  return { name: '', description: '', lore: '' }
}

/** Validação local (mensagens iguais às do servidor). */
export function validateWorldForm(form: WorldInput): WorldFormErrors {
  const errors: WorldFormErrors = {}
  const name = form.name.trim()
  if (!name) errors.name = 'Dê um nome ao mundo'
  else if (name.length > WORLD_LIMITS.name) errors.name = `O nome deve ter no máximo ${WORLD_LIMITS.name} caracteres`
  if (form.description.trim().length > WORLD_LIMITS.description) errors.description = `A descrição deve ter no máximo ${WORLD_LIMITS.description} caracteres`
  if (form.lore.length > WORLD_LIMITS.lore) errors.lore = `O livro do mundo deve ter no máximo ${WORLD_LIMITS.lore} caracteres`
  return errors
}

export function worldPayload(form: WorldInput): WorldInput {
  return { name: form.name.trim(), description: form.description.trim(), lore: form.lore }
}

export type WorldGroupId = 'mine' | 'playing'

export const WORLD_GROUPS: { id: WorldGroupId; label: string; empty: string }[] = [
  { id: 'mine', label: 'Seus mundos', empty: 'Você ainda não criou nenhum mundo. Crie um para guardar o cenário das suas campanhas.' },
  { id: 'playing', label: 'Das mesas onde você joga', empty: 'Quando o Mestre de uma mesa sua usar um mundo, ele aparece aqui.' },
]

export function groupWorlds(worlds: WorldSummary[]): Record<WorldGroupId, WorldSummary[]> {
  return { mine: worlds.filter((w) => w.isMine), playing: worlds.filter((w) => !w.isMine) }
}

/** "Nenhuma mesa", "1 mesa", "3 mesas". */
export function tableCountLabel(count: number): string {
  return count === 0 ? 'Nenhuma mesa' : count === 1 ? '1 mesa' : `${count} mesas`
}

/**
 * Opções do mundo da mesa: "Sem mundo" (0) e os mundos do Mestre. O mundo atual sempre
 * aparece, mesmo que não esteja na lista.
 */
export function worldOptions(worlds: WorldSummary[], current?: TableWorld | null): { value: number; label: string }[] {
  const mine = worlds.filter((w) => w.isMine).map((w) => ({ value: w.id, label: w.name }))
  if (current && !mine.some((o) => o.value === current.id)) mine.unshift({ value: current.id, label: current.name })
  return [{ value: 0, label: 'Sem mundo' }, ...mine]
}

/** Valor do select (0 = sem mundo) → o que vai para a API. */
export function worldIdPayload(value: number): number | null {
  return value > 0 ? value : null
}

/**
 * Opções do mundo de uma ficha: "Sem mundo" (0), os seus e os das mesas onde você joga.
 * O mundo atual sempre aparece, mesmo que não esteja na lista.
 */
export function sheetWorldOptions(worlds: WorldSummary[], current?: TableWorld | null): { value: number; label: string }[] {
  const options = worlds.map((w) => ({ value: w.id, label: w.isMine ? w.name : `${w.name} (de ${w.ownerName})` }))
  if (current && !options.some((o) => o.value === current.id)) options.unshift({ value: current.id, label: current.name })
  return [{ value: 0, label: 'Sem mundo' }, ...options]
}

// ── Filtro por mundo nas listas de fichas e de criaturas ──

/** Valor do filtro: 0 = todos, -1 = sem mundo, senão o id do mundo. */
export const NO_WORLD = -1

export function worldSelectFilterOptions(worlds: { id: number; name: string }[]): { value: number; label: string }[] {
  return [{ value: 0, label: 'Todos os mundos' }, ...worlds.map((w) => ({ value: w.id, label: w.name })), { value: NO_WORLD, label: 'Sem mundo' }]
}

/** Filtro → parâmetro `worldId` da lista de fichas (`0` no servidor = sem mundo; sem ele = todos). */
export function worldQuery(filter: number): number | undefined {
  if (filter === NO_WORLD) return 0
  return filter > 0 ? filter : undefined
}

/** Filtra no navegador (bestiário). */
export function matchesWorld(item: { world?: TableWorld | null }, filter: number): boolean {
  if (filter === 0) return true
  if (filter === NO_WORLD) return !item.world
  return item.world?.id === filter
}

/** Cabe na mesa: a mesa ou o item sem mundo, ou o mesmo mundo (igual ao servidor). */
export function fitsTableWorld(tableWorldId: number | null | undefined, item: { world?: TableWorld | null }): boolean {
  return !tableWorldId || !item.world || item.world.id === tableWorldId
}

// ── Filtro das mesas por mundo ──

/** `all`, `none` (sem mundo) ou `w<id>`. */
export type WorldFilter = 'all' | 'none' | `w${number}`

export function worldFilterOptions(tables: { world?: TableWorld | null }[]): { value: WorldFilter; label: string }[] {
  const worlds = new Map<number, string>()
  for (const t of tables) if (t.world) worlds.set(t.world.id, t.world.name)
  if (!worlds.size) return []
  const options: { value: WorldFilter; label: string }[] = [{ value: 'all', label: 'Todas' }]
  for (const [id, name] of [...worlds].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))) options.push({ value: `w${id}`, label: name })
  if (tables.some((t) => !t.world)) options.push({ value: 'none', label: 'Sem mundo' })
  return options
}

export function filterByWorld<T extends { world?: TableWorld | null }>(tables: T[], filter: WorldFilter): T[] {
  if (filter === 'all') return tables
  if (filter === 'none') return tables.filter((t) => !t.world)
  const id = Number(filter.slice(1))
  return tables.filter((t) => t.world?.id === id)
}
