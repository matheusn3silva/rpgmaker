/** Registro da aventura: o diário da mesa. */
export const JOURNAL_LIMITS = { title: 80, body: 10_000, perTable: 1_000, page: 20 } as const

/** Quem edita/apaga uma entrada: o autor ou o Mestre. */
export function canEditJournalEntry(entry: { authorId: number | null }, viewer: { userId: number; isMaster: boolean }): boolean {
  return viewer.isMaster || (entry.authorId !== null && entry.authorId === viewer.userId)
}
