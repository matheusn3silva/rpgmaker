import { describe, expect, it } from 'vitest'
import {
  abilitiesTitle,
  changeKind,
  clampHp,
  countByCreatureKind,
  filterByCreatureKind,
  CREATURE_LIMITS,
  creaturePayload,
  creatureToForm,
  emptyCreatureForm,
  formulaIn,
  KIND_INFO,
  KIND_RULES,
  normalizeSheet,
  notesPreview,
  optionalStat,
  searchCreatures,
  SPECIAL_EFFECTS,
  validateCreatureForm,
} from '@/domain/bestiary'
import { newAttack, newPulseAbility } from '@/domain/combat-sheet'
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
    expect(validateCreatureForm(wolf({ physicalDefense: -1 }))).toHaveProperty('physicalDefense')
    expect(validateCreatureForm(wolf({ supernaturalDefense: 1.5 }))).toHaveProperty('supernaturalDefense')
    expect(validateCreatureForm(wolf({ hitValue: 1000 }))).toHaveProperty('hitValue')
    expect(validateCreatureForm(wolf({ movement: NaN }))).toHaveProperty('movement')
    expect(validateCreatureForm(wolf({ notes: 'x'.repeat(CREATURE_LIMITS.notes + 1) }))).toHaveProperty('notes')
    expect(validateCreatureForm(wolf({ physicalDefense: 12, supernaturalDefense: 6, hitValue: 13, movement: null, notes: 'Mordida' }))).toEqual({})
  })

  it('o envio tira os espaços e as linhas sem nome (o Acerto do ataque vai junto)', () => {
    const payload = creaturePayload(
      wolf({ name: '  Lobo ', attacks: [{ name: ' Mordida ', hit: 14, damage: ' 1d6+2 ', effect: '' }, { ...newAttack(), damage: '1d4' }] }),
    )
    expect(payload).toMatchObject({ name: 'Lobo', attacks: [{ name: 'Mordida', hit: 14, damage: '1d6+2', effect: '' }] })
  })

  it('as Notas do Mestre só vão no Chefão (decisão do autor em 2026-12-24)', () => {
    expect(creaturePayload(wolf({ notes: ' Foge com metade da Vida ' })).notes).toBe('')
    expect(creaturePayload({ ...wolf({ notes: 'Fase 2' }), kind: 'MINI_CHEFE', pulses: 1 }).notes).toBe('')
    expect(creaturePayload({ ...wolf({ notes: ' Fase 2 \n' }), kind: 'CHEFE', pulses: 2 }).notes).toBe('Fase 2')
    expect(KIND_RULES.CHEFE.notes && !KIND_RULES.MONSTRO.notes && !KIND_RULES.MINI_CHEFE.notes).toBe(true)
  })

  it('converte uma criatura salva em formulário (cópia, sem id e imagem)', () => {
    const saved = { ...wolf(), id: 1, imageUrl: null, world: { id: 3, name: 'Terra' }, onBoard: 0, attacks: [{ name: 'Mordida', hit: null, damage: '1d6', effect: '' }] }
    const form = creatureToForm(saved)
    expect(form).not.toHaveProperty('id')
    // O mundo vira o id que vai para o servidor
    expect(form).not.toHaveProperty('world')
    expect(form.worldId).toBe(3)
    form.attacks[0]!.name = 'Outra'
    expect(saved.attacks[0]!.name).toBe('Mordida')
  })

  it('trocar o tipo ajusta os Pulsos e tira o que o tipo não tem', () => {
    const upgraded = { ...newPulseAbility(), name: 'Grito', cost: 3, upgradeCost: 2, upgrade: 'Em área' }
    const boss = { ...emptyCreatureForm('CHEFE'), pulses: 3, emberPulses: 2, storyRole: 'Vilão', abilities: [upgraded, { ...newPulseAbility(), name: 'Garra' }] }
    const mini = changeKind(boss, 'MINI_CHEFE')
    expect(mini).toMatchObject({ kind: 'MINI_CHEFE', pulses: 1, emberPulses: 0, storyRole: '' })
    // Mini-chefe: 1 habilidade, custa 1 Pulso, sem aprimoramento
    expect(mini.abilities).toEqual([{ ...upgraded, cost: 1, upgradeCost: 0, upgrade: '' }])
    expect(changeKind(mini, 'MONSTRO')).toMatchObject({ pulses: 0, abilities: [] })
  })

  it('Chefão: até 3 habilidades, custo até os Pulsos e aprimoramento só com Pulso de Brasa', () => {
    const ability = { ...newPulseAbility(), name: 'Chama', cost: 3, upgradeCost: 2, upgrade: '4d6' }
    const four = Array.from({ length: 4 }, (_, i) => ({ ...ability, name: `H${i}` }))
    const boss = normalizeSheet({ ...emptyCreatureForm('CHEFE'), pulses: 2, emberPulses: 1, abilities: four })
    expect(boss.abilities).toHaveLength(3)
    expect(boss.abilities[0]).toMatchObject({ cost: 2, upgradeCost: 1, upgrade: '4d6' })
    const noEmber = normalizeSheet({ ...emptyCreatureForm('CHEFE'), pulses: 3, emberPulses: 0, abilities: [ability] })
    expect(noEmber.abilities[0]).toMatchObject({ cost: 3, upgradeCost: 0, upgrade: '' })
    expect(abilitiesTitle('MINI_CHEFE')).toBe('Habilidade de Pulso')
    expect(abilitiesTitle('CHEFE')).toBe('Habilidades de Pulso')
  })

  it('os textos e a Corrosão seguem as fichas do sistema', () => {
    expect(KIND_INFO.CHEFE.label).toBe('Chefão / Inteligente')
    expect(KIND_INFO.MONSTRO.hint).toContain('efeitos embutidos')
    const names = SPECIAL_EFFECTS.flatMap((g) => g.effects.map((e) => e.name))
    expect(names).toEqual(expect.arrayContaining(['Corrosão (Física)', 'Corrosão (Sobrenatural)']))
    expect(names).not.toContain('Corrosão')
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
