import { Injectable, Logger } from '@nestjs/common'
import type { Namespace } from 'socket.io'

/** Sala do Socket.IO de uma mesa. */
export const tableRoom = (tableId: number) => `table:${tableId}`

/** Eventos que o servidor manda para quem está com a mesa aberta. */
export const TABLE_EVENTS = {
  /** Algo da mesa mudou (membros, personagens, grade): o cliente recarrega a mesa. */
  changed: 'table:changed',
  /** Uma peça andou: `{ id, x, y, byUserId }` (o cliente só atualiza a peça). */
  tokenMoved: 'token:moved',
  /** A mesa foi excluída ou o usuário foi removido dela. */
  closed: 'table:closed',
  /** Quem está com a mesa aberta agora: `{ userIds }`. */
  presence: 'presence',
} as const

/**
 * Ponte entre o TablesService (regras + banco) e o gateway (Socket.IO).
 * O service avisa aqui depois de salvar; sem gateway (ex.: testes unitários) não faz nada.
 */
@Injectable()
export class TableEvents {
  private readonly logger = new Logger(TableEvents.name)
  private server: Namespace | null = null

  attach(server: Namespace) {
    this.server = server
  }

  changed(tableId: number) {
    this.server?.to(tableRoom(tableId)).emit(TABLE_EVENTS.changed, { tableId })
  }

  tokenMoved(tableId: number, token: { id: number; x: number; y: number }, byUserId: number) {
    this.server?.to(tableRoom(tableId)).emit(TABLE_EVENTS.tokenMoved, { ...token, byUserId })
  }

  /** Mesa excluída: avisa todos e esvazia a sala. */
  deleted(tableId: number) {
    if (!this.server) return
    this.server.to(tableRoom(tableId)).emit(TABLE_EVENTS.closed, { tableId, reason: 'deleted' })
    this.server.in(tableRoom(tableId)).socketsLeave(tableRoom(tableId))
  }

  /** Jogador saiu ou foi removido: tira as conexões dele da sala e avisa os outros. */
  async memberGone(tableId: number, userId: number) {
    if (!this.server) return
    try {
      const room = tableRoom(tableId)
      const sockets = await this.server.in(room).fetchSockets()
      for (const socket of sockets) {
        if (socket.data.userId !== userId) continue
        socket.emit(TABLE_EVENTS.closed, { tableId, reason: 'removed' })
        socket.leave(room)
      }
      this.changed(tableId)
      await this.presence(tableId)
    } catch (err) {
      this.logger.warn(`Falha ao remover conexões da mesa ${tableId}: ${String(err)}`)
    }
  }

  async presence(tableId: number) {
    if (!this.server) return
    const sockets = await this.server.in(tableRoom(tableId)).fetchSockets()
    const userIds = [...new Set(sockets.map((s) => s.data.userId as number))]
    this.server.to(tableRoom(tableId)).emit(TABLE_EVENTS.presence, { userIds })
  }
}
