import { beforeEach, describe, expect, test, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useCharacterStore } from '@/stores/character.store'
import type { CharacterSummary } from '@/types/character.types'

vi.mock('@/api/characters.api', () => ({
  charactersApi: { getAll: vi.fn(), delete: vi.fn() },
}))

import { charactersApi } from '@/api/characters.api'

const summary = (id: number) => ({ id, name: `P${id}` }) as CharacterSummary

function page(ids: number[], pageNumber: number, total: number) {
  return { data: { data: ids.map(summary), pagination: { page: pageNumber, limit: 6, total, totalPages: Math.ceil(total / 6) } } }
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  vi.mocked(charactersApi.delete).mockResolvedValue({} as never)
})

describe('character store — deleteCharacter', () => {
  test('recarrega a página atual sem mostrar carregamento (total e grade corretos)', async () => {
    const store = useCharacterStore()
    vi.mocked(charactersApi.getAll).mockResolvedValueOnce(page([1, 2, 3, 4, 5, 6], 1, 8) as never)
    await store.fetchCharacters(1)

    vi.mocked(charactersApi.getAll).mockResolvedValueOnce(page([1, 3, 4, 5, 6, 7], 1, 7) as never)
    const deletion = store.deleteCharacter(2)
    expect(store.loading).toBe(false)
    await deletion

    expect(charactersApi.delete).toHaveBeenCalledWith(2)
    expect(charactersApi.getAll).toHaveBeenLastCalledWith(1, undefined, undefined, undefined, undefined)
    expect(store.characters.map((c) => c.id)).toEqual([1, 3, 4, 5, 6, 7])
    expect(store.pagination!.total).toBe(7)
  })

  test('volta uma página quando o último personagem da página é excluído', async () => {
    const store = useCharacterStore()
    vi.mocked(charactersApi.getAll).mockResolvedValueOnce(page([7], 2, 7) as never)
    await store.fetchCharacters(2)

    vi.mocked(charactersApi.getAll).mockResolvedValueOnce(page([1, 2, 3, 4, 5, 6], 1, 6) as never)
    await store.deleteCharacter(7)

    expect(charactersApi.getAll).toHaveBeenLastCalledWith(1, undefined, undefined, undefined, undefined)
    expect(store.pagination!.page).toBe(1)
  })
})

describe('character store — filtro Personagem / NPC', () => {
  test('pede ao servidor só o tipo escolhido (Todos = sem filtro)', async () => {
    const store = useCharacterStore()
    vi.mocked(charactersApi.getAll).mockResolvedValue(page([1], 1, 1) as never)
    store.kind = 'NPC'
    await store.fetchCharacters(1)
    expect(charactersApi.getAll).toHaveBeenLastCalledWith(1, undefined, 'NPC', undefined, undefined)
    store.kind = 'ALL'
    await store.fetchCharacters(2)
    expect(charactersApi.getAll).toHaveBeenLastCalledWith(2, undefined, undefined, undefined, undefined)
  })

  test('filtro por sistema de RPG (0 = todos)', async () => {
    const store = useCharacterStore()
    vi.mocked(charactersApi.getAll).mockResolvedValue(page([1], 1, 1) as never)
    store.systemId = 7
    await store.fetchCharacters(1)
    expect(charactersApi.getAll).toHaveBeenLastCalledWith(1, undefined, undefined, 7, undefined)
  })

  test('filtro por mundo (0 = todos, -1 = sem mundo)', async () => {
    const store = useCharacterStore()
    vi.mocked(charactersApi.getAll).mockResolvedValue(page([1], 1, 1) as never)
    store.worldId = 3
    await store.fetchCharacters(1)
    expect(charactersApi.getAll).toHaveBeenLastCalledWith(1, undefined, undefined, undefined, 3)
    store.worldId = -1
    await store.fetchCharacters(1)
    expect(charactersApi.getAll).toHaveBeenLastCalledWith(1, undefined, undefined, undefined, 0)
  })
})
