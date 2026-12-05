import { describe, expect, it } from 'vitest'
import {
  clampHp,
  CREATURE_LIMITS,
  creaturePayload,
  creatureToForm,
  emptyCreatureForm,
  notesPreview,
  searchCreatures,
  validateCreatureForm,
} from '@/domain/bestiary'

describe('formulário da criatura', () => {
  it('começa vazio, com Vida 10', () => {
    expect(emptyCreatureForm()).toEqual({ name: '', maxHp: 10, notes: '' })
  })

  it('valida nome, Vida e anotações', () => {
    expect(validateCreatureForm({ name: '  ', maxHp: 10, notes: '' })).toHaveProperty('name')
    expect(validateCreatureForm({ name: 'x'.repeat(51), maxHp: 10, notes: '' })).toHaveProperty('name')
    expect(validateCreatureForm({ name: 'Lobo', maxHp: 0, notes: '' })).toHaveProperty('maxHp')
    expect(validateCreatureForm({ name: 'Lobo', maxHp: 2.5, notes: '' })).toHaveProperty('maxHp')
    expect(validateCreatureForm({ name: 'Lobo', maxHp: 10, notes: 'x'.repeat(CREATURE_LIMITS.notes + 1) })).toHaveProperty('notes')
    expect(validateCreatureForm({ name: 'Lobo', maxHp: 14, notes: 'Mordida' })).toEqual({})
  })

  it('o envio tira os espaços das pontas', () => {
    expect(creaturePayload({ name: '  Lobo ', maxHp: 14, notes: ' Mordida \n' })).toEqual({ name: 'Lobo', maxHp: 14, notes: 'Mordida' })
  })

  it('converte uma criatura salva em formulário', () => {
    expect(creatureToForm({ id: 1, name: 'Lobo', maxHp: 14, notes: 'n', imageUrl: null, onBoard: 0 })).toEqual({ name: 'Lobo', maxHp: 14, notes: 'n' })
  })
})

describe('clampHp', () => {
  it('arredonda e mantém nos limites', () => {
    expect(clampHp('12.6')).toBe(13)
    expect(clampHp(0)).toBe(1)
    expect(clampHp(99999)).toBe(CREATURE_LIMITS.maxHp)
    expect(clampHp('abc')).toBe(1)
  })
})

describe('searchCreatures', () => {
  const list = [
    { name: 'Aranha Gigante', notes: 'Picada com **veneno**' },
    { name: 'Lobo Cinzento', notes: 'Ataca em bando' },
    { name: 'Espírito da Árvore', notes: '' },
  ]

  it('sem busca, devolve tudo', () => {
    expect(searchCreatures(list, '  ')).toHaveLength(3)
  })

  it('acha pelo nome ou pelas anotações, sem ligar para acentos e maiúsculas', () => {
    expect(searchCreatures(list, 'lobo').map((c) => c.name)).toEqual(['Lobo Cinzento'])
    expect(searchCreatures(list, 'VENENO').map((c) => c.name)).toEqual(['Aranha Gigante'])
    expect(searchCreatures(list, 'arvore').map((c) => c.name)).toEqual(['Espírito da Árvore'])
  })
})

describe('notesPreview', () => {
  it('primeira linha de conteúdo, sem Markdown (títulos só se não houver outra)', () => {
    expect(notesPreview('\n# Ataques\n- Mordida 1d6')).toBe('Mordida 1d6')
    expect(notesPreview('## Só um título')).toBe('Só um título')
    expect(notesPreview('**Mordida** 1d6')).toBe('Mordida 1d6')
    expect(notesPreview('')).toBe('')
  })

  it('corta textos longos com reticências', () => {
    const text = notesPreview('a'.repeat(200), 20)
    expect(text).toHaveLength(20)
    expect(text.endsWith('…')).toBe(true)
  })
})
