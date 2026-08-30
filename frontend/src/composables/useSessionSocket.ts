import { ref } from 'vue'
import { io, Socket } from 'socket.io-client'

let socket:Socket | null = null

export function useSessionSocket() {
    const connected = ref(false)
    const currentRole = ref<'MESTRE' | 'JOGADOR' | null>(null)
    const error = ref('')

    function connect() {
        socket = io(import.meta.env.VITE_API_URL, {
            withCredentials: true,
            transports: ['websocket']
        })

        socket.on('connect', () => {
            connected.value = true
            error.value = ''
        })

        socket.on('connect_error', (err) => {
            error.value = err.message
        })

        socket.on('session:entered', ({ role }) => {
            currentRole.value = role
        })

        socket.on('error', ({ message }) => {
            error.value = message
        })

        socket.on('session:character-added', (data) => {
            console.log('Personagem adicionado a mesa:', data)
        })
    }

    function enterSession(sessionId: number) {
        socket?.emit('session:enter', { sessionId })
    }

    function disconnect() {
        socket?.disconnect()
        connected.value = false
    }

    return { connect, enterSession, disconnect, connected, currentRole, error }
}