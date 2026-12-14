import api from './axios.instance'
import type { Character, PaginatedCharacters } from '@/types/character.types'

/** 12 por página: a galeria de cartões fica completa com 2 colunas (celular), 3 (tablet) ou 4 (computador). */
export const CHARACTERS_PER_PAGE = 12

export const charactersApi = {
    /**
     * `systemId`: só as fichas de um sistema; `worldId`: só as de um mundo (`0` = sem mundo);
     * `search`: parte do nome. Sem eles, todas.
     */
    getAll(page = 1, limit = CHARACTERS_PER_PAGE, systemId?: number, worldId?: number, search?: string) {
        return api.get<PaginatedCharacters>('/characters', {
            params: { page, limit, systemId, worldId, search }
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
