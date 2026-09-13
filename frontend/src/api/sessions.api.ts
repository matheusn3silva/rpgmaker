import type { SessionCharacterToken } from '@/types/session.types'
import type { Character } from '@/types/character.types'
import api from './axios.instance'

export const sessionsApi = {
    create() {
        return api.post<{ id: number, code: string }>('/sessions')
    },
    join(code: string) {
        return api.post<{ id: number, code: string, role: 'MESTRE' | 'JOGADOR' }>('/sessions/join', { code })
    },
    leave(sessionId: number) {
        return api.delete<{ message: string }>(`/sessions/${sessionId}/leave`)
    },
    getCharacters(sessionId: number) {
        return api.get<SessionCharacterToken[]>(`/sessions/${sessionId}/characters`)
    },
    moveCharacter(sessionId: number, sessionCharacterId: number, x: number, y: number) {
        return api.patch(`/sessions/${sessionId}/characters/${sessionCharacterId}/position`, { x, y })
    },
    getCharacterSheet(sessionId: number, sessionCharacterId: number) {
        return api.get<Character>(`/sessions/${sessionId}/characters/${sessionCharacterId}/sheet`)
    },
    getById(sessionId: number) {
        return api.get<{ id: number; code: string; backgroundUrl: string | null }>(`/sessions/${sessionId}`)
    },
    uploadBackground(sessionId: number, file: File) {
        const formData = new FormData()
        formData.append('background', file)
        return api.post<{ backgroundUrl: string }>(`/sessions/${sessionId}/background`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        })
    },
    addCharacter(sessionId: number, characterId: number) {
        return api.post(`/sessions/${sessionId}/characters`, { characterId })
    },
    updateBackgroundTransform(sessionId: number, transform: { x: number; y: number; scale: number }) {
        return api.patch(`/sessions/${sessionId}/background-transform`, transform)
    },
    removeCharacter(sessionId: number, sessionCharacterId: number) {
        return api.delete(`/sessions/${sessionId}/characters/${sessionCharacterId}`)
    },
    unpositionCharacter(sessionId: number, sessionCharacterId: number) {
        return api.patch(`/sessions/${sessionId}/characters/${sessionCharacterId}/position`, { x: null, y: null })
    }
}