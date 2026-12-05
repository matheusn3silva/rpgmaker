import { canSeeContent, nextRevealedAt, normalizeSharedWith } from './content-rules'

const mestre = { userId: 1, isMaster: true }
const ana = { userId: 2, isMaster: false }
const beto = { userId: 3, isMaster: false }

describe('conteúdos da mesa', () => {
  it('escondido: só o Mestre vê', () => {
    const c = { visibility: 'ESCONDIDO' as const, sharedWith: [] }
    expect(canSeeContent(c, mestre)).toBe(true)
    expect(canSeeContent(c, ana)).toBe(false)
  })

  it('todos: todos veem; escolhidos: só quem está na lista', () => {
    expect(canSeeContent({ visibility: 'TODOS', sharedWith: [] }, beto)).toBe(true)
    const c = { visibility: 'ESCOLHIDOS' as const, sharedWith: [2] }
    expect(canSeeContent(c, ana)).toBe(true)
    expect(canSeeContent(c, beto)).toBe(false)
  })

  it('lista de quem vê: só jogadores da mesa, sem repetidos, e vazia fora de ESCOLHIDOS', () => {
    expect(normalizeSharedWith('ESCOLHIDOS', [3, 2, 3, 99], [2, 3])).toEqual([2, 3])
    expect(normalizeSharedWith('TODOS', [2], [2, 3])).toEqual([])
    expect(normalizeSharedWith('ESCONDIDO', [2], [2, 3])).toEqual([])
  })

  it('revelado em: agora ao revelar ou mudar quem vê; null ao esconder; senão mantém', () => {
    const now = new Date('2026-12-05T20:00:00Z')
    const before = new Date('2026-12-01T20:00:00Z')
    expect(nextRevealedAt({ visibility: 'ESCONDIDO', sharedWith: [], revealedAt: null }, { visibility: 'TODOS', sharedWith: [] }, now)).toBe(now)
    expect(nextRevealedAt({ visibility: 'TODOS', sharedWith: [], revealedAt: before }, { visibility: 'ESCONDIDO', sharedWith: [] }, now)).toBeNull()
    expect(nextRevealedAt({ visibility: 'TODOS', sharedWith: [], revealedAt: before }, { visibility: 'TODOS', sharedWith: [] }, now)).toBe(before)
    expect(nextRevealedAt({ visibility: 'ESCOLHIDOS', sharedWith: [2], revealedAt: before }, { visibility: 'ESCOLHIDOS', sharedWith: [2, 3] }, now)).toBe(now)
  })
})
