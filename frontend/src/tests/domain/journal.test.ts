import { describe, expect, it } from 'vitest'
import { appendOlder, canEditJournalEntry, entryByline, upsertEntry } from '@/domain/journal'
import type { JournalEntry } from '@/types/campaign.types'

const entry = (id: number, extra: Partial<JournalEntry> = {}): JournalEntry => ({
  id,
  title: `E${id}`,
  body: '.',
  authorId: 2,
  authorName: 'Ana',
  createdAt: '2026-12-05T10:00:00.000Z',
  updatedAt: '2026-12-05T10:00:00.000Z',
  ...extra,
})

describe('canEditJournalEntry', () => {
  it('autor ou Mestre', () => {
    expect(canEditJournalEntry({ authorId: 2 }, { userId: 2, isMaster: false })).toBe(true)
    expect(canEditJournalEntry({ authorId: 2 }, { userId: 3, isMaster: false })).toBe(false)
    expect(canEditJournalEntry({ authorId: null }, { userId: 3, isMaster: true })).toBe(true)
    expect(canEditJournalEntry({ authorId: null }, { userId: undefined, isMaster: false })).toBe(false)
  })
})

describe('upsertEntry', () => {
  it('entrada nova vai para o topo; editada fica no lugar', () => {
    const list = [entry(3), entry(1)]
    expect(upsertEntry(list, entry(4)).map((e) => e.id)).toEqual([4, 3, 1])
    const edited = upsertEntry(list, entry(1, { title: 'novo' }))
    expect(edited.map((e) => e.id)).toEqual([3, 1])
    expect(edited[1]!.title).toBe('novo')
  })
})

describe('appendOlder', () => {
  it('não repete entradas que já estão na lista', () => {
    expect(appendOlder([entry(5), entry(4)], [entry(4), entry(3)]).map((e) => e.id)).toEqual([5, 4, 3])
  })
})

describe('entryByline', () => {
  it('autor, data e se foi editado', () => {
    expect(entryByline(entry(1))).toBe('por Ana · 05/12/2026')
    expect(entryByline(entry(1, { authorName: null, updatedAt: '2026-12-06T10:00:00.000Z' }))).toBe('por ex-membro · 05/12/2026 (editado)')
  })
})
