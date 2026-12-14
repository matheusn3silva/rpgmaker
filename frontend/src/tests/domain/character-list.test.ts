import { describe, expect, it } from 'vitest'
import { CHARACTER_SEARCH_MAX, characterSubtitle, searchQuery } from '@/domain/character-list'

describe('lista de personagens — busca', () => {
  it('vai sem os espaços das pontas; vazia (ou só espaços) não busca', () => {
    expect(searchQuery('  Iris ')).toBe('Iris')
    expect(searchQuery('')).toBeUndefined()
    expect(searchQuery('   ')).toBeUndefined()
  })

  it('corta no limite do servidor (60 letras)', () => {
    expect(searchQuery('a'.repeat(80))).toHaveLength(CHARACTER_SEARCH_MAX)
  })
})

describe('lista de personagens — cartão', () => {
  it('raça e classe, o que houver', () => {
    expect(characterSubtitle({ race: 'Humana', class_name: 'Lumen' })).toBe('Humana · Lumen')
    expect(characterSubtitle({ race: '', class_name: 'Lumen' })).toBe('Lumen')
    expect(characterSubtitle({ race: 'Elfo', class_name: null })).toBe('Elfo')
  })
})
