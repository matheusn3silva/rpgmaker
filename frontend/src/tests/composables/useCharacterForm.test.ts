import { beforeEach, describe, expect, test, vi } from 'vitest'
import { useCharacterForm } from '@/composables/useCharacterForm'
import { setPendingImport } from '@/composables/useCharacterImport'
import { parseCharacterFile } from '@/domain/character-transfer'

vi.mock('@/api/characters.api', () => ({
  charactersApi: {
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    createSkill: vi.fn(),
    updateSkill: vi.fn(),
    deleteSkill: vi.fn(),
  },
}))
vi.mock('@/api/classes.api', () => ({ classesApi: { getAll: vi.fn() } }))
vi.mock('@/api/proficiencies.api', () => ({ proficienciesApi: { getAll: vi.fn() } }))
vi.mock('@/api/systems.api', () => ({ systemsApi: { list: vi.fn(), get: vi.fn() } }))
vi.mock('@/api/worlds.api', () => ({ worldsApi: { list: vi.fn().mockResolvedValue({ data: [] }) } }))

import { charactersApi } from '@/api/characters.api'
import { classesApi } from '@/api/classes.api'
import { proficienciesApi } from '@/api/proficiencies.api'
import { systemsApi } from '@/api/systems.api'

const OFFICIAL = { id: 1, key: 'RPGMAKER', name: 'RPG Maker', official: true, isMine: false }

// Classe oficial do RPG Maker: cada classe é de um sistema e tem o atributo da Centelha
const LUMEN = {
  id: 3,
  name: 'Lumen',
  archetype: 'LUMEN',
  description: '',
  sparkAttribute: 'intelligence',
  sparkFormula: '(INT + POD) ÷ 2',
  usesSpark: true,
  official: true,
  isMine: false,
  isPublic: true,
  system: { id: 1, name: 'RPG Maker', key: 'RPGMAKER' },
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(classesApi.getAll).mockResolvedValue({ data: [LUMEN] } as never)
  vi.mocked(proficienciesApi.getAll).mockResolvedValue({
    data: [
      { id: 1, name: 'Ocultismo', category: 'SOBRENATURAL' },
      { id: 2, name: 'Medicina', category: 'PRATICA' },
    ],
  } as never)
  vi.mocked(charactersApi.create).mockResolvedValue({ data: { id: 42 } } as never)
  vi.mocked(systemsApi.list).mockResolvedValue({ data: [OFFICIAL] } as never)
})

describe('useCharacterForm — sistema de RPG', () => {
  test('ficha nova começa no sistema oficial', async () => {
    const state = useCharacterForm(null)
    await state.load()
    expect(state.form.value.systemId).toBe(1)
  })

  test('vindo da mesa com o sistema privado do Mestre: busca o sistema e o deixa no formulário', async () => {
    vi.mocked(systemsApi.get).mockResolvedValue({ data: { id: 9, key: null, name: 'Caseiro do Mestre' } } as never)
    const state = useCharacterForm(null, 9)
    await state.load()
    expect(state.form.value.systemId).toBe(9)
    expect(state.currentSystem.value).toEqual({ id: 9, key: null, name: 'Caseiro do Mestre' })
  })

  test('sistema que não pode ver: volta para o oficial', async () => {
    vi.mocked(systemsApi.get).mockRejectedValue(new Error('404'))
    const state = useCharacterForm(null, 9)
    await state.load()
    expect(state.form.value.systemId).toBe(1)
  })
})

describe('useCharacterForm — ficha do sistema', () => {
  const HORROR = { id: 5, key: null, name: 'Horror', official: false, isMine: true }
  const FIELDS = [
    { id: 'for', label: 'Força', type: 'ATRIBUTO' },
    { id: 'san', label: 'Sanidade', type: 'RECURSO' },
  ]

  beforeEach(() => {
    vi.mocked(systemsApi.list).mockResolvedValue({ data: [OFFICIAL, HORROR] } as never)
  })

  test('o oficial não busca campos; trocar para um sistema com campos carrega os campos dele', async () => {
    vi.mocked(systemsApi.get).mockResolvedValue({ data: { ...HORROR, sheetFields: FIELDS } } as never)
    const state = useCharacterForm(null)
    await state.load()
    expect(systemsApi.get).not.toHaveBeenCalled()
    expect(state.sheetFields.value).toEqual([])

    state.form.value.systemId = 5
    await vi.waitFor(() => expect(state.sheetFields.value).toEqual(FIELDS))
    expect(systemsApi.get).toHaveBeenCalledWith(5)
  })

  test('salva os valores limpos junto com a ficha', async () => {
    vi.mocked(systemsApi.get).mockResolvedValue({ data: { ...HORROR, sheetFields: FIELDS } } as never)
    const state = useCharacterForm(null, 5)
    await state.load()
    Object.assign(state.form.value, { name: 'Iris', race: 'Humana', classId: 3 })
    state.sheetValues.value = { for: 60, san: { current: 70, max: 50 }, sumiu: 1 }

    await state.save()
    expect(charactersApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ systemId: 5, systemSheet: { for: 60, san: { current: 50, max: 50 } } }),
    )
  })

  test('edição: usa os campos que vieram com o personagem; sem conhecer os campos, não manda valores', async () => {
    vi.mocked(charactersApi.getById).mockResolvedValue({
      data: {
        id: 7, name: 'Iris', race: 'Humana', classId: 3, kind: 'PERSONAGEM', skills: [], proficiencies: [],
        // Sistema de usuário: sem o Arquétipo (só do RPG Maker), a classe é opcional
        system: { ...HORROR, sheetFields: FIELDS, baseParts: ['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'] }, systemSheet: { for: 40 },
      },
    } as never)
    const state = useCharacterForm(7)
    await state.load()
    expect(systemsApi.get).not.toHaveBeenCalled()
    expect(state.sheetFields.value).toEqual(FIELDS)
    expect(state.sheetValues.value).toEqual({ for: 40 })

    // Troca para um sistema que não abre: a ficha não manda valores (o servidor mantém os atuais)
    vi.mocked(systemsApi.get).mockRejectedValue(new Error('404'))
    state.form.value.systemId = 8
    await vi.waitFor(() => expect(systemsApi.get).toHaveBeenCalledWith(8))
    await state.save()
    expect(vi.mocked(charactersApi.update).mock.calls[0]![1]).not.toHaveProperty('systemSheet')
  })
})

describe('useCharacterForm — novo personagem', () => {
  test('carrega classes e perícias, com todas as perícias em 0', async () => {
    const state = useCharacterForm(null)
    await state.load()

    expect(state.classes.value).toHaveLength(1)
    expect(state.proficiencyValues.value).toEqual({ 1: 0, 2: 0 })
    expect(charactersApi.getById).not.toHaveBeenCalled()
  })

  test('não envia nada com campos obrigatórios vazios e passa a mostrar os erros', async () => {
    const state = useCharacterForm(null)
    await state.load()

    expect(state.errors.value).toEqual({})
    const id = await state.save()

    expect(id).toBeNull()
    expect(state.errors.value.name).toBeDefined()
    expect(charactersApi.create).not.toHaveBeenCalled()
  })

  test('prévia da Centelha segue o arquétipo escolhido', async () => {
    const state = useCharacterForm(null)
    await state.load()
    expect(state.sparkPreview.value).toBeNull()

    Object.assign(state.form.value, { classId: 3, intelligence: 17, power: 12 })
    expect(state.sparkPreview.value).toBe(14)
  })

  test('cria o personagem, depois as habilidades e por fim a foto', async () => {
    const calls: string[] = []
    vi.mocked(charactersApi.create).mockImplementation(async () => (calls.push('create'), { data: { id: 42 } }) as never)
    vi.mocked(charactersApi.createSkill).mockImplementation(async () => (calls.push('skill'), {}) as never)
    const uploadPhoto = vi.fn(async () => calls.push('photo'))

    const state = useCharacterForm(null)
    await state.load()
    Object.assign(state.form.value, { name: 'Iris', race: 'Meio-sombra', classId: 3 })
    state.saveSkill({ type: 'ATIVA_ACAO', name: 'Sombra', description: 'Some', sparkCost: 1, emberCost: 0, upgradeDescription: '', resourceField: null, resourceCost: 0, targeting: null })

    const id = await state.save(uploadPhoto)

    expect(id).toBe(42)
    expect(calls).toEqual(['create', 'skill', 'photo'])
    expect(uploadPhoto).toHaveBeenCalledWith(42)
    expect(vi.mocked(charactersApi.create).mock.calls[0]![0]).toMatchObject({
      name: 'Iris',
      proficiencies: [
        { proficiencyId: 1, value: 0 },
        { proficiencyId: 2, value: 0 },
      ],
    })
  })
})

describe('useCharacterForm — edição', () => {
  beforeEach(() => {
    vi.mocked(charactersApi.getById).mockResolvedValue({
      data: {
        id: 7,
        name: 'Ômega',
        race: 'Humana',
        classId: 3,
        level: 1,
        photoUrl: 'http://x/photo.png',
        proficiencies: [{ id: 1, proficiencyId: 1, value: 16, proficiency: {} }],
        skills: [{ id: 5, name: 'Sussurro', description: 'Eco', sparkCost: 3, emberCost: 0, upgradeDescription: null }],
      },
    } as never)
  })

  test('preenche o formulário, as perícias, as habilidades e a foto atual', async () => {
    const state = useCharacterForm(7)
    await state.load()

    expect(state.form.value.name).toBe('Ômega')
    expect(state.proficiencyValues.value).toEqual({ 1: 16, 2: 0 })
    expect(state.skills.value.map((s) => s.id)).toEqual([5])
    expect(state.existingPhotoUrl.value).toBe('http://x/photo.png')
  })

  test('salva com PUT e aplica as mudanças de habilidades (editar, remover)', async () => {
    const state = useCharacterForm(7)
    await state.load()

    const [existing] = state.skills.value
    state.saveSkill({ ...existing!, name: 'Sussurro Astral' }, existing!.tempId)
    state.saveSkill({ type: 'PASSIVA', name: 'Nova', description: 'x', sparkCost: 0, emberCost: 0, upgradeDescription: '', resourceField: null, resourceCost: 0, targeting: null })
    state.removeSkill(state.skills.value[1]!) // remove a nova (sem id): não chama a API

    const id = await state.save()

    expect(id).toBe(7)
    expect(charactersApi.create).not.toHaveBeenCalled()
    expect(charactersApi.update).toHaveBeenCalledWith(7, expect.objectContaining({ name: 'Ômega' }))
    expect(charactersApi.updateSkill).toHaveBeenCalledWith(7, 5, expect.objectContaining({ name: 'Sussurro Astral' }))
    expect(charactersApi.createSkill).not.toHaveBeenCalled()
    expect(charactersApi.deleteSkill).not.toHaveBeenCalled()
  })

  test('remover uma habilidade salva chama DELETE ao salvar', async () => {
    const state = useCharacterForm(7)
    await state.load()

    state.removeSkill(state.skills.value[0]!)
    await state.save()

    expect(charactersApi.deleteSkill).toHaveBeenCalledWith(7, 5)
  })

  test('erro ao carregar vira mensagem (a tela mostra no lugar do formulário)', async () => {
    vi.mocked(charactersApi.getById).mockRejectedValue(new Error('Personagem não encontrado'))
    const state = useCharacterForm(99)
    await state.load()

    expect(state.loadError.value).toBe('Personagem não encontrado')
    expect(state.loading.value).toBe(false)
  })
})

describe('useCharacterForm — importação de arquivo', () => {
  const fileFor = (character: Record<string, unknown>) => {
    const result = parseCharacterFile(JSON.stringify({ format: 'rpgmaker.character', version: 1, character }))
    if (!result.ok) throw new Error(result.error)
    return result.file
  }

  test('um "novo personagem" com importação pendente vem preenchido e com aviso', async () => {
    setPendingImport(
      fileFor({
        name: 'Ômega Lis',
        race: 'Humana',
        archetype: 'LUMEN',
        proficiencies: [{ name: 'Ocultismo', value: 12 }, { name: 'Alquimia', value: 3 }],
        skills: [{ name: 'Chama Fria', description: 'Gelo.' }],
      }),
    )

    const state = useCharacterForm(null)
    await state.load()

    expect(state.imported.value).toBe(true)
    expect(state.form.value).toMatchObject({ name: 'Ômega Lis', race: 'Humana', classId: 3 })
    expect(state.proficiencyValues.value).toEqual({ 1: 12, 2: 0 })
    expect(state.skills.value.map((s) => s.name)).toEqual(['Chama Fria'])
    expect(state.importWarnings.value).toEqual([expect.stringContaining('Alquimia')])
  })

  test('a importação é usada uma vez só e salva como um personagem novo', async () => {
    setPendingImport(fileFor({ name: 'Ômega Lis', race: 'Humana', archetype: 'LUMEN', skills: [{ name: 'Chama Fria' }] }))
    const first = useCharacterForm(null)
    await first.load()
    await first.save()

    expect(charactersApi.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ômega Lis', classId: 3 }))
    expect(charactersApi.createSkill).toHaveBeenCalledWith(42, expect.objectContaining({ name: 'Chama Fria' }))

    const second = useCharacterForm(null)
    await second.load()
    expect(second.imported.value).toBe(false)
    expect(second.form.value.name).toBe('')
  })

  test('editar um personagem existente ignora uma importação pendente', async () => {
    vi.mocked(charactersApi.getById).mockResolvedValue({
      data: { id: 5, name: 'Existente', race: 'Elfo', classId: 3, proficiencies: [], skills: [] },
    } as never)
    setPendingImport(fileFor({ name: 'Importado' }))

    const state = useCharacterForm(5)
    await state.load()

    expect(state.imported.value).toBe(false)
    expect(state.form.value.name).toBe('Existente')
  })
})
