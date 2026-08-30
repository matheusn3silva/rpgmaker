import { ref } from 'vue'
import { io, Socket } from 'socket.io-client'
import type { SessionCharacterToken } from '@/types/session.types'

let socket: Socket | null = null

const connected = ref(false)
const currentRole = ref<'MESTRE' | 'JOGADOR' | null>(null)
const error = ref('')
const sessionCharacters = ref<SessionCharacterToken[]>([])   // ← movido pra cá

export function useSessionSocket() {
  function connect() {
    socket = io(import.meta.env.VITE_API_URL, { withCredentials: true, transports: ['websocket'] })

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
      console.log('Personagem adicionado à mesa:', data)
    })

    socket.on('chat:new-message', (message) => {
      console.log('Nova mensagem:', message)
    })

    socket.on('session:token-moved', (data) => {
      const token = sessionCharacters.value.find(sc => sc.id === data.sessionCharacterId)
      if (token) {
        token.positionX = data.positionX
        token.positionY = data.positionY
      }
    })
  }

  function enterSession(sessionId: number) {
    socket?.emit('session:enter', { sessionId })
  }

  function disconnect() {
    socket?.disconnect()
    connected.value = false
  }

  return { connect, enterSession, disconnect, connected, currentRole, error, sessionCharacters }
}