import type { SessionCharacterToken } from '@/types/session.types'
import api from './axios.instance'

export const sessionsApi = {
    create() {
        return api.post<{ id: number, code: string}>('/sessions')
    },
    join(code: string) {
        return api.post<{ id: number, code: string, role: 'MESTRE' | 'JOGADOR'}>('/sessions/join', { code })
    },
    leave(sessionId: number) {
        return api.delete<{ message: string }>(`/sessions/${sessionId}/leave`)
    },
    getCharacters(sessionId: number) {
        return api.get<SessionCharacterToken[]>(`/sessions/${sessionId}/characters`)
    },
    moveCharacter(sessionId: number, sessionCharacterId: number, x: number, y: number) {
        return api.patch(`/sessions/${sessionId}/characters/${sessionCharacterId}/position`, { x, y })
    }

}