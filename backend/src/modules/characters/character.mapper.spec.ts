import { Prisma } from '@prisma/client'
import { CharacterMapper, toCharacterSummary } from './character.mapper'
import type { CharacterInputDto } from './dto/character-input.dto'

const minimal: CharacterInputDto = { name: 'Aragorn', race: 'Humano', classId: 1 }

describe('CharacterMapper', () => {
  it('aplica valores padrão e converte textos vazios em null', () => {
    expect(CharacterMapper.toCharacterData({ ...minimal, personality: '', history: '' })).toEqual({
      name: 'Aragorn',
      race: 'Humano',
      classId: 1,
      level: 0,
      age: 0,
      personality: null,
      occupation: null,
      history: null,
      coins: 0,
      height: 0,
      weight: 0,
      kind: 'PERSONAGEM',
      npc: Prisma.DbNull,
    })
  })

  it('NPC: guarda a ficha de NPC normalizada; Personagem nunca guarda', () => {
    const npc = { importance: 'SECUNDARIO' as const, secrets: [' Deve dinheiro ', 'outro'] }
    expect(CharacterMapper.toCharacterData({ ...minimal, kind: 'NPC', npc }).npc).toMatchObject({
      importance: 'SECUNDARIO',
      secrets: ['Deve dinheiro'],
      relation: 'DESCONHECIDA',
    })
    expect(CharacterMapper.toCharacterData({ ...minimal, npc }).npc).toBe(Prisma.DbNull)
  })

  it('usa 10 para atributos não informados', () => {
    const attributes = CharacterMapper.toAttributes({ ...minimal, strength: 18 })
    expect(attributes.strength).toBe(18)
    expect(attributes.power).toBe(10)
    expect(attributes.size).toBe(10)
    expect(Object.keys(attributes)).toHaveLength(8)
  })

  it('monta o status: Iniciativa digitada, o resto calculado', () => {
    const status = CharacterMapper.toStatus(
      { ...minimal, dexterity: 17, power: 12, constitution: 13, size: 11, initiative: 2 },
      'SHARD',
    )
    // Vida (13+11)/2 = 12 · Centelha (17+12)/2 = 14 · Brasa 12/2 = 6 · Alma 12×12 = 144 · Movimento: FOR 10 < TAM 11 < DES 17 → 8
    expect(status).toEqual({ initiative: 2, vitality: 12, spark: 14, embers: 6, soul: 144, movement: 8 })
  })

  it('sem valores enviados, calcula (criação); com valores, eles valem (edição ou importação)', () => {
    expect(CharacterMapper.toStatus({ ...minimal, power: 15 } as CharacterInputDto, 'LUMEN').embers).toBe(7)
    const sent = { ...minimal, power: 15, embers: 40, vitality: 25 } as CharacterInputDto
    expect(CharacterMapper.toStatus(sent, 'LUMEN')).toMatchObject({ embers: 40, vitality: 25 })
  })

  it('na edição, o que não veio fica com o valor salvo (mudar atributos não recalcula)', () => {
    const saved = { vitality: 30, spark: 20, embers: 9, soul: 200, movement: 9 }
    const dto = { ...minimal, power: 2, constitution: 2, spark: 21 } as CharacterInputDto
    expect(CharacterMapper.toStatus(dto, 'ASHEN', saved)).toMatchObject({ vitality: 30, spark: 21, embers: 9, soul: 200, movement: 9 })
  })

  it('remove perícias duplicadas mantendo o último valor', () => {
    expect(
      CharacterMapper.uniqueProficiencies([
        { proficiencyId: 1, value: 3 },
        { proficiencyId: 2, value: 5 },
        { proficiencyId: 1, value: 9 },
      ]),
    ).toEqual([
      { proficiencyId: 1, value: 9 },
      { proficiencyId: 2, value: 5 },
    ])
  })

  it('aceita lista de perícias ausente', () => {
    expect(CharacterMapper.uniqueProficiencies(undefined)).toEqual([])
  })
})

describe('toCharacterSummary', () => {
  const base = {
    id: 1,
    name: 'Iris',
    race: 'Elfa',
    level: 2,
    classId: 3,
    photoUrl: null,
    createdAt: new Date('2026-01-01'),
    history: null,
    class: { name: 'Shard', archetype: 'SHARD' as const },
    system: { id: 1, name: 'RPG Maker', key: 'RPGMAKER', baseParts: ['ARQUETIPO', 'ATRIBUTOS', 'PERICIAS', 'HABILIDADES'] },
  }

  it('inclui os recursos para o card da lista', () => {
    const status = { vitality: 20, spark: 14, embers: 1, soul: 0, initiative: 3, movement: 2 }
    const summary = toCharacterSummary({ ...base, status } as never)
    expect(summary).toMatchObject({ class_name: 'Shard', archetype: 'SHARD', status })
  })

  it('ficha de sistema sem Arquétipo: sem classe, com as partes do sistema', () => {
    const summary = toCharacterSummary({ ...base, classId: null, class: null, system: { ...base.system, baseParts: ['PERICIAS'] }, status: null } as never)
    expect(summary).toMatchObject({ classId: null, class_name: null, archetype: null, system: { baseParts: ['PERICIAS'] } })
  })

  it('status null quando o personagem ainda não tem status', () => {
    expect(toCharacterSummary({ ...base, status: null } as never).status).toBeNull()
  })
})
