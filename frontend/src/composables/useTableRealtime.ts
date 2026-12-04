import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { io, type Socket } from 'socket.io-client'
import { API_URL } from '@/api/axios.instance'

export interface TableRealtimeHandlers {
  /** Uma peça andou (movida por qualquer membro, inclusive você). */
  onTokenMoved: (move: { id: number; x: number; y: number; byUserId: number }) => void
  /** Membros, personagens ou grade mudaram: recarregue a mesa. Também é chamado ao reconectar. */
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
  socket.on('token:moved', handlers.onTokenMoved)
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
