import type { JournalEntry } from '@/types/campaign.types'

/** Registro da aventura: regras puras (espelho de `tables/domain/journal-rules.ts`). */
export const JOURNAL_LIMITS = { title: 80, body: 10_000, page: 20 } as const

/** Quem edita/apaga: o autor ou o Mestre. */
export function canEditJournalEntry(entry: Pick<JournalEntry, 'authorId'>, viewer: { userId: number | undefined; isMaster: boolean }): boolean {
  return viewer.isMaster || (entry.authorId !== null && entry.authorId === viewer.userId)
}

/** Põe (ou troca) a entrada mantendo a ordem do registro: mais recente primeiro. */
export function upsertEntry(entries: JournalEntry[], entry: JournalEntry): JournalEntry[] {
  return [entry, ...entries.filter((e) => e.id !== entry.id)].sort((a, b) => b.id - a.id)
}

/** Junta uma página mais antiga sem repetir (um aviso em tempo real pode ter chegado antes). */
export function appendOlder(entries: JournalEntry[], older: JournalEntry[]): JournalEntry[] {
  const seen = new Set(entries.map((e) => e.id))
  return [...entries, ...older.filter((e) => !seen.has(e.id))]
}

/** "por Ana · 05/12/2026" (quem excluiu a conta vira "ex-membro"). */
export function entryByline(entry: Pick<JournalEntry, 'authorName' | 'createdAt' | 'updatedAt'>): string {
  const date = new Date(entry.createdAt).toLocaleDateString('pt-BR')
  const edited = entry.updatedAt !== entry.createdAt ? ' (editado)' : ''
  return `por ${entry.authorName ?? 'ex-membro'} · ${date}${edited}`
}
