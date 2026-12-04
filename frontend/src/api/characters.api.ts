import api from './axios.instance'
import type { Character, PaginatedCharacters } from '@/types/character.types'

/** 5 por página: com o card "Criar novo personagem" a grade de 2 colunas fica completa (6). */
export const CHARACTERS_PER_PAGE = 5

export const charactersApi = {
    getAll(page = 1, limit = CHARACTERS_PER_PAGE) {
        return api.get<PaginatedCharacters>('/characters', {
            params: { page, limit }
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
