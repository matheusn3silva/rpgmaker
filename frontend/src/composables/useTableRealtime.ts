import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { io, type Socket } from 'socket.io-client'
import { API_URL } from '@/api/axios.instance'
import type { BoardCombat, BoardDrawing, BoardScene, BoardToken } from '@/types/table.types'
import type { SheetChangedNotice } from '@/domain/sheet-sync'
import type { ChatMessage } from '@/types/play.types'
import type { JournalEntry } from '@/types/campaign.types'
import type { RulerLine } from '@/domain/ruler'

/** Régua de outra pessoa (`id` = a conexão dela; `ruler: null` = parou de medir). */
export interface RemoteRuler {
  id: string
  userId: number
  ruler: RulerLine | null
}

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
  /** O Mestre desfez a limpeza: a lista inteira de desenhos da cena. */
  onDrawingsRestored: (payload: { sceneId: number; drawings: BoardDrawing[] } & ByUser) => void
  /** Alguém está medindo com a régua (ou parou). */
  onRuler: (payload: RemoteRuler) => void
  /** A batalha da cena começou, mudou (vez, rodada, fila) ou terminou (`combat: null`). */
  onCombat: (payload: { sceneId: number; combat: BoardCombat | null } & ByUser) => void
  /** O Mestre trocou/ajustou o mapa, a grade ou a névoa de uma cena. */
  onScene: (payload: BoardScene & ByUser) => void
  /** O Mestre mudou a cena que todos veem: recarregue a mesa. */
  /** O Mestre levou `userIds` (jogadores) para a cena `sceneId`. */
  onSceneActivated: (payload: { sceneId: number; userIds: number[] }) => void
  /** Mensagem ou rolagem nova no chat (inclusive as suas). */
  onChatMessage: (message: ChatMessage) => void
  /** A ficha de um personagem mudou (na mesa ou, com `fromEditor`, na tela do personagem). */
  onSheetChanged: (payload: SheetChangedNotice) => void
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
  socket.on('drawing:restored', handlers.onDrawingsRestored)
  socket.on('ruler', handlers.onRuler)
  socket.on('combat:changed', handlers.onCombat)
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

  /** Manda a sua régua para os outros da mesa (`null` = parou de medir). Não é salva. */
  function sendRuler(ruler: RulerLine | null) {
    if (socket.connected) socket.emit('ruler:move', { ruler })
  }

  return { connected, online, sendRuler }
}
