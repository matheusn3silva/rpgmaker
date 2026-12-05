import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { io, type Socket } from 'socket.io-client'
import { API_URL } from '@/api/axios.instance'
import type { BoardDrawing, BoardScene, BoardToken } from '@/types/table.types'
import type { ChatMessage } from '@/types/play.types'
import type { JournalEntry } from '@/types/campaign.types'

/** Cada aviso traz quem fez a mudança (para ignorar o "eco" das suas). */
interface ByUser {
  byUserId: number
}

export interface TableRealtimeHandlers {
  /** Peça nova ou que mudou (posição, Vida, Centelha). */
  onToken: (payload: { token: BoardToken } & ByUser) => void
  onTokensRemoved: (payload: { ids: number[] } & ByUser) => void
  onDrawingAdded: (payload: { drawing: BoardDrawing } & ByUser) => void
  onDrawingRemoved: (payload: { id: number } & ByUser) => void
  /** O Mestre limpou os desenhos de uma cena. */
  onDrawingsCleared: (payload: { sceneId: number } & ByUser) => void
  /** O Mestre trocou/ajustou o mapa, a grade ou a névoa de uma cena. */
  onScene: (payload: BoardScene & ByUser) => void
  /** O Mestre mudou a cena que todos veem: recarregue a mesa. */
  onSceneActivated: (payload: { sceneId: number }) => void
  /** Mensagem ou rolagem nova no chat (inclusive as suas). */
  onChatMessage: (message: ChatMessage) => void
  /** Inventário ou rolagens prontas de um personagem mudaram. */
  onSheetChanged: (payload: { characterId: number } & ByUser) => void
  /** Conteúdos mudaram: buscar a lista de novo (o aviso não traz dados). */
  onContentsChanged: () => void
  /** Entrada do registro da aventura nova ou editada (inclusive as suas). */
  onJournalSaved: (payload: { entry: JournalEntry } & ByUser) => void
  onJournalRemoved: (payload: { id: number } & ByUser) => void
  /** Nome, regra ou membros mudaram: recarregue a mesa. Também é chamado ao reconectar. */
  onChanged: () => void
  /** A mesa foi excluída ou você foi removido. */
  onClosed: (reason: 'deleted' | 'removed') => void
}

/**
 * Conexão em tempo real com a mesa aberta (Socket.IO, namespace `/tables`).
 * Usa o mesmo cookie do login. Os comandos continuam pela API REST; daqui só
 * chegam os avisos. Fecha sozinha ao sair da tela.
 */
export function useTableRealtime(tableId: Ref<number>, handlers: TableRealtimeHandlers) {
  const connected = ref(false)
  /** Usuários com a mesa aberta agora. */
  const online = ref<number[]>([])

  const socket: Socket = io(`${API_URL}/tables`, { withCredentials: true, transports: ['websocket', 'polling'] })
  let firstConnect = true

  function watchTable() {
    socket.emit('table:watch', { tableId: tableId.value })
  }

  socket.on('connect', () => {
    connected.value = true
    watchTable()
    // Ao reconectar, algo pode ter mudado enquanto estávamos fora.
    if (!firstConnect) handlers.onChanged()
    firstConnect = false
  })
  socket.on('disconnect', () => {
    connected.value = false
    online.value = []
  })
  socket.on('presence', (payload: { userIds: number[] }) => (online.value = payload.userIds))
  socket.on('token:added', handlers.onToken)
  socket.on('token:updated', handlers.onToken)
  socket.on('token:removed', handlers.onTokensRemoved)
  socket.on('drawing:added', handlers.onDrawingAdded)
  socket.on('drawing:removed', handlers.onDrawingRemoved)
  socket.on('drawing:cleared', handlers.onDrawingsCleared)
  socket.on('board:scene', handlers.onScene)
  socket.on('scene:activated', handlers.onSceneActivated)
  socket.on('chat:message', (payload: { message: ChatMessage }) => handlers.onChatMessage(payload.message))
  socket.on('sheet:changed', handlers.onSheetChanged)
  socket.on('contents:changed', () => handlers.onContentsChanged())
  socket.on('journal:saved', handlers.onJournalSaved)
  socket.on('journal:removed', handlers.onJournalRemoved)
  socket.on('table:changed', () => handlers.onChanged())
  socket.on('table:closed', (payload: { reason: 'deleted' | 'removed' }) => handlers.onClosed(payload.reason))

  // Trocou de mesa sem sair da tela (ex.: link para outra mesa)
  watch(tableId, (id, previous) => {
    // O servidor tira a conexão da mesa anterior ao entrar na nova
    if (id !== previous && socket.connected) watchTable()
  })

  onBeforeUnmount(() => {
    socket.removeAllListeners()
    socket.disconnect()
  })

  return { connected, online }
}
