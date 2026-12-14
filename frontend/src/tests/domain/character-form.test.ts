import { describe, expect, test } from 'vitest'
import {
  emptyForm,
  formFromCharacter,
  planSkillChanges,
  skillDraftFrom,
  toSkillPayload,
  proficiencyValuesFrom,
  toCharacterPayload,
  validateForm,
} from '@/domain/character-form'
import type { Character, SkillDraft } from '@/types/character.types'

const character = {
  id: 3,
  name: 'Ômega Lis',
  race: 'Humana',
  classId: 3,
  level: 0,
  age: 58,
  personality: null,
  occupation: 'Bibliotecária',
  coins: 300,
  height: 1.7,
  weight: null,
  history: null,
  attributes: {
    id: 9,
    characterId: 3,
    strength: 8,
    dexterity: 10,
    constitution: 10,
    intelligence: 17,
    education: 16,
    presence: 11,
    size: 12,
    power: 12,
  },
  status: { vitality: 18, spark: 14, embers: 1, soul: 0, movement: 1 },
  proficiencies: [
    { id: 1, value: 16, proficiencyId: 9, proficiency: { id: 9, name: 'Ocultismo', category: 'SOBRENATURAL' } },
  ],
} as unknown as Character

describe('formFromCharacter', () => {
  test('copia os dados e troca nulos pelos padrões do formulário', () => {
    const form = formFromCharacter(character)

    expect(form.name).toBe('Ômega Lis')
    expect(form.personality).toBe('')
    expect(form.weight).toBe(0)
    expect(form.history).toBe('')
    expect(form.intelligence).toBe(17)
    expect(form.size).toBe(12)
    expect(form).not.toHaveProperty('embers') // a Brasa é calculada (POD ÷ 2)
  })

  test('não leva campos internos do banco nem a Centelha', () => {
    const form = formFromCharacter(character) as unknown as Record<string, unknown>

    expect(form).not.toHaveProperty('id')
    expect(form).not.toHaveProperty('characterId')
    // Vida, Centelha, Brasa, Alma e Movimento são calculados pelo servidor
    for (const key of ['spark', 'embers', 'vitality', 'soul', 'movement']) expect(form).not.toHaveProperty(key)
  })

  test('sem atributos/status, mantém os padrões', () => {
    const form = formFromCharacter({ ...character, attributes: null, status: null })
    expect(form.strength).toBe(10)
    expect(form.size).toBe(10)
    expect(form).not.toHaveProperty('initiative')
  })
})

describe('validateForm', () => {
  test('exige nome, raça e classe', () => {
    expect(validateForm(emptyForm())).toEqual({
      name: 'Informe o nome.',
      race: 'Informe a raça.',
      classId: 'Escolha uma classe.',
    })
  })

  test('nome só com espaços conta como vazio; respeita os limites do backend', () => {
    const errors = validateForm({ ...emptyForm(), name: '   ', race: 'x'.repeat(31), classId: 1 })
    expect(errors.name).toBe('Informe o nome.')
    expect(errors.race).toBe('Máximo de 30 caracteres.')
  })

  test('formulário válido não tem erros', () => {
    expect(validateForm({ ...emptyForm(), name: 'Iris', race: 'Meio-sombra', classId: 2 })).toEqual({})
  })

  test('sistema sem Arquétipo: não pede classe', () => {
    expect(validateForm({ ...emptyForm(), name: 'Rook', race: 'Humano' }, ['ATRIBUTOS', 'PERICIAS'])).toEqual({})
    expect(validateForm({ ...emptyForm(), name: 'Rook', race: 'Humano' }, [])).toEqual({})
  })
})

describe('toCharacterPayload', () => {
  test('texto vazio vai como ausente (o backend grava null) e perícias viram lista', () => {
    const payload = toCharacterPayload(
      { ...emptyForm(), name: 'Iris', race: 'X', classId: 2, personality: '  ', history: '' },
      { 9: 16, 4: 0 },
    )

    expect(payload.personality).toBeUndefined()
    expect(payload.history).toBeUndefined()
    // Sem mundo vai como null (na edição, tira a ficha do mundo)
    expect(payload.worldId).toBeNull()
    expect(toCharacterPayload({ ...emptyForm(), worldId: 4 }, {}).worldId).toBe(4)
    expect(payload.proficiencies).toEqual([
      { proficiencyId: 4, value: 0 },
      { proficiencyId: 9, value: 16 },
    ])
  })

  test('classe em qualquer sistema; 0 = sem classe', () => {
    expect(toCharacterPayload({ ...emptyForm(), classId: 7 }, {}).classId).toBe(7)
    expect(toCharacterPayload({ ...emptyForm(), classId: 0 }, {}).classId).toBeNull()
  })

  test('a ficha de personagem não tem tipo nem ficha de NPC (NPCs ficam no menu NPCs)', () => {
    expect(emptyForm()).not.toHaveProperty('kind')
    expect(toCharacterPayload(emptyForm(), {})).not.toHaveProperty('npc')
  })

  test('valores de perícia inválidos viram inteiros não negativos', () => {
    const payload = toCharacterPayload(emptyForm(), { 1: -3, 2: 7.8, 3: Number.NaN })
    expect(payload.proficiencies.map((p) => p.value)).toEqual([0, 7, 0])
  })
})

test('proficiencyValuesFrom monta o mapa id → valor', () => {
  expect(proficiencyValuesFrom(character)).toEqual({ 9: 16 })
})

test('planSkillChanges separa novas, existentes e removidas', () => {
  const drafts = [
    { tempId: 'a', name: 'Nova' },
    { tempId: 'b', id: 5, name: 'Existente' },
  ] as SkillDraft[]

  const plan = planSkillChanges(drafts, [7])

  expect(plan.create.map((s) => s.name)).toEqual(['Nova'])
  expect(plan.update.map((s) => s.id)).toEqual([5])
  expect(plan.remove).toEqual([7])
})

describe('tipo da habilidade', () => {
  test('a habilidade salva traz o tipo para o formulário e o envia de volta', () => {
    const draft = skillDraftFrom({ id: 7, name: 'Salto', type: 'ATIVA_MOVIMENTO', description: 'Pula', sparkCost: 1, emberCost: 0, upgradeDescription: null, resourceField: null, resourceCost: 0, targeting: null })
    expect(draft).toMatchObject({ id: 7, type: 'ATIVA_MOVIMENTO', upgradeDescription: '' })
    expect(toSkillPayload(draft)).toMatchObject({ type: 'ATIVA_MOVIMENTO', name: 'Salto' })
  })

  test('Recurso da habilidade: só vai com os Recursos do sistema carregados, e só um deles', () => {
    const draft = skillDraftFrom({ id: 8, name: 'Raio', type: 'ATIVA_ACAO', description: 'Dano 1d6', sparkCost: 0, emberCost: 0, upgradeDescription: null, resourceField: 'mana', resourceCost: 2, targeting: null })
    expect(draft).toMatchObject({ resourceField: 'mana', resourceCost: 2 })
    // Sem a lista (campos do sistema não carregados): o servidor mantém o atual
    expect(toSkillPayload(draft)).not.toHaveProperty('resourceField')
    expect(toSkillPayload(draft, [{ id: 'mana', label: 'Mana' }])).toMatchObject({ resourceField: 'mana', resourceCost: 2 })
    // Outro sistema, sem esse Recurso: a habilidade fica sem custo
    expect(toSkillPayload(draft, [])).toMatchObject({ resourceField: null, resourceCost: 0 })
  })
})

describe('status editáveis (o cálculo vale só na criação)', () => {
  test('ficha nova: sem status no formulário nem no envio (o servidor calcula)', () => {
    const form = emptyForm()
    expect(form.status).toBeNull()
    const payload = toCharacterPayload(form, {}) as Record<string, unknown>
    for (const key of ['status', 'vitality', 'spark', 'embers', 'soul', 'movement']) expect(payload).not.toHaveProperty(key)
  })

  test('ficha salva: traz os status e envia os valores editados (inteiros, entre 0 e o máximo)', () => {
    const form = formFromCharacter(character)
    expect(form.status).toEqual({ vitality: 18, spark: 14, embers: 1, soul: 0, movement: 1 })
    form.status = { ...form.status!, vitality: 25.7, soul: -4 }
    expect(toCharacterPayload(form, {})).toMatchObject({ vitality: 25, spark: 14, embers: 1, soul: 0, movement: 1 })
  })
})
