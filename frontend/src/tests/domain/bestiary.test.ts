import { describe, expect, it } from 'vitest'
import {
  canAddAbility,
  changeKind,
  clampHp,
  countByCreatureKind,
  filterByCreatureKind,
  CREATURE_LIMITS,
  creaturePayload,
  creatureToForm,
  emptyCreatureForm,
  formulaIn,
  newAbility,
  notesPreview,
  optionalStat,
  searchCreatures,
  validateCreatureForm,
} from '@/domain/bestiary'
import type { CreatureInput } from '@/types/creature.types'

const wolf = (extra: Partial<CreatureInput> = {}): CreatureInput => ({ ...emptyCreatureForm(), name: 'Lobo', maxHp: 14, ...extra })

describe('formulário da criatura', () => {
  it('começa como Monstro comum, com Vitalidade 10, DES 10 e sem Pulsos', () => {
    expect(emptyCreatureForm()).toMatchObject({ name: '', maxHp: 10, dexterity: 10, notes: '', kind: 'MONSTRO', pulses: 0, attacks: [], abilities: [] })
    expect(emptyCreatureForm('CHEFE').pulses).toBe(2)
  })

  it('valida nome, Vitalidade, números da ficha e notas', () => {
    expect(validateCreatureForm(wolf({ name: '  ' }))).toHaveProperty('name')
    expect(validateCreatureForm(wolf({ name: 'x'.repeat(51) }))).toHaveProperty('name')
    expect(validateCreatureForm(wolf({ maxHp: 0 }))).toHaveProperty('maxHp')
    expect(validateCreatureForm(wolf({ maxHp: 2.5 }))).toHaveProperty('maxHp')
    expect(validateCreatureForm(wolf({ dexterity: -1 }))).toHaveProperty('dexterity')
    expect(validateCreatureForm(wolf({ dexterity: CREATURE_LIMITS.dexterity + 1 }))).toHaveProperty('dexterity')
    expect(validateCreatureForm(wolf({ dexterity: 0 }))).not.toHaveProperty('dexterity')
    expect(validateCreatureForm(wolf({ defense: -1 }))).toHaveProperty('defense')
    expect(validateCreatureForm(wolf({ movement: NaN }))).toHaveProperty('movement')
    expect(validateCreatureForm(wolf({ notes: 'x'.repeat(CREATURE_LIMITS.notes + 1) }))).toHaveProperty('notes')
    expect(validateCreatureForm(wolf({ defense: 12, movement: null, notes: 'Mordida' }))).toEqual({})
  })

  it('o envio tira os espaços e as linhas sem nome', () => {
    const payload = creaturePayload(
      wolf({ name: '  Lobo ', notes: ' Mordida \n', attacks: [{ name: ' Mordida ', damage: ' 1d6+2 ', effect: '' }, { name: '', damage: '1d4', effect: '' }] }),
    )
    expect(payload).toMatchObject({ name: 'Lobo', notes: 'Mordida', attacks: [{ name: 'Mordida', damage: '1d6+2', effect: '' }] })
  })

  it('converte uma criatura salva em formulário (cópia, sem id e imagem)', () => {
    const saved = { ...wolf(), id: 1, imageUrl: null, world: { id: 3, name: 'Terra' }, onBoard: 0, attacks: [{ name: 'Mordida', damage: '1d6', effect: '' }] }
    const form = creatureToForm(saved)
    expect(form).not.toHaveProperty('id')
    // O mundo vira o id que vai para o servidor
    expect(form).not.toHaveProperty('world')
    expect(form.worldId).toBe(3)
    form.attacks[0]!.name = 'Outra'
    expect(saved.attacks[0]!.name).toBe('Mordida')
  })

  it('trocar o tipo ajusta os Pulsos e tira o que o tipo não tem', () => {
    const boss = { ...emptyCreatureForm('CHEFE'), pulses: 3, spark: 10, storyRole: 'Vilão', abilities: [newAbility('PULSO'), newAbility('PULSO_BRASA')] }
    const mini = changeKind(boss, 'MINI_CHEFE')
    expect(mini).toMatchObject({ kind: 'MINI_CHEFE', pulses: 1, spark: null, storyRole: '' })
    expect(mini.abilities.map((a) => a.kind)).toEqual(['PULSO'])
    expect(changeKind(mini, 'MONSTRO')).toMatchObject({ pulses: 0, abilities: [] })
  })

  it('limite de habilidades por tipo', () => {
    const mini = emptyCreatureForm('MINI_CHEFE')
    expect(canAddAbility(mini, 'PULSO')).toBe(true)
    expect(canAddAbility({ ...mini, abilities: [newAbility('PULSO')] }, 'PULSO')).toBe(false)
    expect(canAddAbility(mini, 'PULSO_BRASA')).toBe(false)
    expect(canAddAbility(emptyCreatureForm(), 'PULSO')).toBe(false)
    expect(canAddAbility(emptyCreatureForm('CHEFE'), 'CENTELHA')).toBe(true)
  })

  it('número opcional: vazio vira null', () => {
    expect(optionalStat('')).toBeNull()
    expect(optionalStat('12')).toBe(12)
    expect(optionalStat('abc')).toBeNaN()
  })
})

describe('formulaIn (dado para rolar na mesa)', () => {
  it('fórmula pura ou dentro do texto', () => {
    expect(formulaIn('1d8 + 2')).toBe('1d8+2')
    expect(formulaIn('Explosão: 2d6 de fogo em área')).toBe('2d6')
    expect(formulaIn('Medo por 2 turnos')).toBeNull()
    expect(formulaIn('5')).toBeNull()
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

describe('filtro por tipo de criatura', () => {
  const list = [
    { name: 'Lobo', kind: 'MONSTRO' as const },
    { name: 'Aranha', kind: 'MONSTRO' as const },
    { name: 'Capitão', kind: 'MINI_CHEFE' as const },
    { name: 'Rei Cinzento', kind: 'CHEFE' as const },
  ]

  it('filtra pelo tipo (Todos = a lista inteira) e conta cada um', () => {
    expect(filterByCreatureKind(list, 'ALL')).toHaveLength(4)
    expect(filterByCreatureKind(list, 'MONSTRO').map((c) => c.name)).toEqual(['Lobo', 'Aranha'])
    expect(filterByCreatureKind(list, 'CHEFE').map((c) => c.name)).toEqual(['Rei Cinzento'])
    expect(countByCreatureKind(list)).toEqual({ ALL: 4, MONSTRO: 2, MINI_CHEFE: 1, CHEFE: 1 })
  })
})
