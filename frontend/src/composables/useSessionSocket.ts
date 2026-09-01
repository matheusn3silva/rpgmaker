import { ref } from 'vue'
import { io, Socket } from 'socket.io-client'
import type { SessionCharacterToken } from '@/types/session.types'

let socket: Socket | null = null

const connected = ref(false)
const currentRole = ref<'MESTRE' | 'JOGADOR' | null>(null)
const error = ref('')
const sessionCharacters = ref<SessionCharacterToken[]>([])
const onlineMembers = ref<{ userId: number; userName: string; role: string }[]>([])

interface ChatMessage {
  type: 'message' | 'roll'
  userId: number
  timestamp: string
  text?: string
  notation?: string
  repeated?: boolean
  rolls?: number[]
  modifier?: number
  total?: number
  results?: { rolls: number[]; modifier: number; total: number }[]
}

const messages = ref<ChatMessage[]>([])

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

    socket.on('session:token-moved', (data) => {
      const token = sessionCharacters.value.find(sc => sc.id === data.sessionCharacterId)
      if (token) {
        token.positionX = data.positionX
        token.positionY = data.positionY
      }
    })

    socket.on('chat:new-message', (message) => {
      messages.value.push(message)
    })

    socket.on('session:presence', (list) => { onlineMembers.value = list })

    socket.on('session:character-added', (token: SessionCharacterToken) => {
      if (!sessionCharacters.value.some(t => t.id === token.id)) {
        sessionCharacters.value.push(token)
      }
    })

    socket.on('session:character-removed', ({ sessionCharacterId }: { sessionCharacterId: number }) => {
      sessionCharacters.value = sessionCharacters.value.filter(t => t.id !== sessionCharacterId)
    })
  }

  function enterSession(sessionId: number) {
    socket?.emit('session:enter', { sessionId })
  }

  function disconnect() {
    socket?.disconnect()
    connected.value = false
  }

  function sendChatMessage(sessionId: number, text: string) {
    socket?.emit('chat:message', { sessionId, text })
  }

  function rollDice(sessionId: number, notation: string) {
    socket?.emit('chat:roll', { sessionId, notation })
  }


  return { connect, enterSession, disconnect, connected, onlineMembers, currentRole, error, sessionCharacters, messages, sendChatMessage, rollDice }
}