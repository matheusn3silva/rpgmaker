import { characterListWhere, searchTerm } from './list-filter'

describe('filtros da lista de personagens', () => {
  it('sem filtro: só as fichas do usuário', () => {
    expect(characterListWhere(7)).toEqual({ userId: 7 })
  })

  it('sistema e mundo (0 = sem mundo)', () => {
    expect(characterListWhere(7, { systemId: 3, worldId: 5 })).toEqual({ userId: 7, systemId: 3, worldId: 5 })
    expect(characterListWhere(7, { worldId: 0 })).toEqual({ userId: 7, worldId: null })
  })

  it('busca pelo nome, sem diferenciar maiúsculas, sem os espaços das pontas', () => {
    expect(characterListWhere(7, { search: '  Iris ' })).toEqual({ userId: 7, name: { contains: 'Iris', mode: 'insensitive' } })
  })

  it('busca vazia ou só com espaços não filtra', () => {
    expect(searchTerm('')).toBeUndefined()
    expect(searchTerm('   ')).toBeUndefined()
    expect(searchTerm(undefined)).toBeUndefined()
    expect(characterListWhere(7, { search: '  ' })).toEqual({ userId: 7 })
  })
})
