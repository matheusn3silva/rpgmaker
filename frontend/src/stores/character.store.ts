import { defineStore } from 'pinia'
import { ref } from 'vue'
import { charactersApi } from '@/api/characters.api'
import type { Character, CharacterSummary, PaginatedCharacters } from '@/types/character.types'
import { worldQuery } from '@/domain/worlds'
import { searchQuery } from '@/domain/character-list'

export const useCharacterStore = defineStore('character', () => {
  const characters = ref<CharacterSummary[]>([])
  const pagination = ref<PaginatedCharacters['pagination'] | null>(null)
  const currentCharacter = ref<Character | null>(null)
  /** Filtro por sistema de RPG (0 = todos). */
  const systemId = ref(0)
  /** Filtro por mundo (0 = todos, -1 = sem mundo; `domain/worlds.ts`). */
  const worldId = ref(0)
  /** Busca pelo nome (o servidor procura em todas as páginas). */
  const search = ref('')

  const loading = ref(false)
  const error = ref<string | null>(null)

  /** `silent` recarrega sem mostrar o estado de carregamento (ex.: após excluir). */
  async function fetchCharacters(page = 1, { silent = false } = {}) {
    if (!silent) loading.value = true
    error.value = null

    try {
      const { data } = await charactersApi.getAll(page, undefined, systemId.value || undefined, worldQuery(worldId.value), searchQuery(search.value))
      characters.value = data.data
      pagination.value = data.pagination
    } catch (err) {
      error.value = (err as Error).message
    } finally {
      loading.value = false
    }
  }

  /**
   * Exclui e recarrega a página atual, para o total e a grade ficarem corretos
   * (o próximo personagem "sobe" da página seguinte). Se a página ficar vazia, volta uma.
   */
  async function deleteCharacter(id: number) {
    await charactersApi.delete(id)

    const page = pagination.value?.page ?? 1
    const pageBecomesEmpty = characters.value.length === 1 && page > 1
    characters.value = characters.value.filter((char) => char.id !== id)

    await fetchCharacters(pageBecomesEmpty ? page - 1 : page, { silent: true })
  }

  async function fetchCharacterById(id: number) {
    loading.value = true
    error.value = null
    currentCharacter.value = null
    try {
      const { data } = await charactersApi.getById(id)
      currentCharacter.value = data
    } catch (err) {
      error.value = (err as Error).message
    } finally {
      loading.value = false
    }
  }

  return { characters, pagination, systemId, worldId, search, loading, error, currentCharacter, fetchCharacters, deleteCharacter, fetchCharacterById }
})
