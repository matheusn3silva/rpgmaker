import api from './axios.instance'
import type { Character, CharacterKind, PaginatedCharacters } from '@/types/character.types'

/** 6 por página: a grade fica completa com 2 colunas (tablet) ou 3 (computador). */
export const CHARACTERS_PER_PAGE = 6

export const charactersApi = {
    /**
     * `kind`: só personagens ou só NPCs; `systemId`: só as fichas de um sistema;
     * `worldId`: só as de um mundo (`0` = sem mundo). Sem eles, todos.
     */
    getAll(page = 1, limit = CHARACTERS_PER_PAGE, kind?: CharacterKind, systemId?: number, worldId?: number) {
        return api.get<PaginatedCharacters>('/characters', {
            params: { page, limit, kind, systemId, worldId }
        })
    },

    getById(id: number) {
        return api.get<Character>(`/characters/${id}`)
    },

    delete(id: number) {
        return api.delete(`/characters/${id}`)
    },

    create(payload: Record<string, unknown>) {
        return api.post<{ id: number }>('/characters', payload)
    },

    update(id: number, payload: Record<string, unknown>) {
        return api.put(`/characters/${id}`, payload)
    },

    createSkill(characterId: number, payload: Record<string, unknown>) {
        return api.post(`/characters/${characterId}/skills`, payload)
    },
    
    updateSkill(characterId: number, skillId: number, payload: Record<string, unknown>) {
        return api.put(`/characters/${characterId}/skills/${skillId}`, payload)
    },

    deleteSkill(characterId: number, skillId: number) {
        return api.delete(`/characters/${characterId}/skills/${skillId}`)
    },

    uploadPhoto(characterId: number, file: File) {
        const formData = new FormData()
        formData.append('photo', file)

        return api.post<{ photoUrl: string }>(
            `characters/${characterId}/photo`,
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } }
        )
    }
}
