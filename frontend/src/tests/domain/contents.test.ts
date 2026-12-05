import { describe, expect, it } from 'vitest'
import { audienceLabel, newlyRevealed, toggleShared } from '@/domain/contents'
import type { TableContent } from '@/types/campaign.types'

const content = (id: number, revealedAt: string | null, extra: Partial<TableContent> = {}): TableContent => ({
  id,
  title: `C${id}`,
  body: '',
  imageUrl: null,
  visibility: null,
  sharedWith: [],
  revealedAt,
  updatedAt: '2026-12-05T00:00:00Z',
  ...extra,
})

describe('conteúdos da mesa', () => {
  it('para quem: escondido, todos ou os nomes dos escolhidos', () => {
    const names = new Map([[2, 'Ana'], [3, 'Beto']])
    expect(audienceLabel({ visibility: 'ESCONDIDO', sharedWith: [] }, names)).toBe('Escondido')
    expect(audienceLabel({ visibility: 'TODOS', sharedWith: [] }, names)).toBe('Todos')
    expect(audienceLabel({ visibility: 'ESCOLHIDOS', sharedWith: [2, 3] }, names)).toBe('Ana, Beto')
    expect(audienceLabel({ visibility: 'ESCOLHIDOS', sharedWith: [9] }, names)).toBe('Ninguém')
  })

  it('avisa só o que é novo ou foi revelado de novo', () => {
    const before = [content(1, '2026-12-05T10:00:00Z'), content(2, '2026-12-05T10:00:00Z')]
    const after = [content(1, '2026-12-05T10:00:00Z'), content(2, '2026-12-05T11:00:00Z'), content(3, '2026-12-05T11:00:00Z')]
    expect(newlyRevealed(before, after).map((c) => c.id)).toEqual([2, 3])
    expect(newlyRevealed(after, after)).toEqual([])
  })

  it('marca e desmarca jogadores', () => {
    expect(toggleShared([3], 2)).toEqual([2, 3])
    expect(toggleShared([2, 3], 2)).toEqual([3])
  })
})
