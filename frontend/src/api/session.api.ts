import api from './axios.instance'

export const sessionApi = {
    create() {
        return api.post<{ id: number, code: string}>('/sessions')
    },
    join(code: string) {
        return api.post<{ id: number, code: string, role: 'MESTRE' | 'JOGADOR'}>('/sessions/join', { code })
    },
    leave(sessionId: number) {
        return api.delete<{ message: string }>(`/sessions/${sessionId}/leave`)
    }
}