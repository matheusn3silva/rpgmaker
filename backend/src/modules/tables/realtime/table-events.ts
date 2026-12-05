import { Injectable, Logger } from '@nestjs/common'
import type { Namespace } from 'socket.io'
import { type BoardScene, type BoardToken, hpPublic, tokenForViewer } from '../board.mapper'

/** Sala do Socket.IO de uma mesa. */
export const tableRoom = (tableId: number) => `table:${tableId}`

/** Eventos que o servidor manda para quem está com a mesa aberta. */
export const TABLE_EVENTS = {
  /** Algo da mesa mudou (nome, regra, membros): o cliente recarrega a mesa. */
  changed: 'table:changed',
  /** Peça nova: `{ token, byUserId }`. */
  tokenAdded: 'token:added',
  /** Peça mudou (posição, Vida, Centelha): `{ token, byUserId }`. */
  tokenUpdated: 'token:updated',
  /** Peça saiu do tabuleiro: `{ ids, byUserId }`. */
  tokenRemoved: 'token:removed',
  /** Desenho novo: `{ drawing, byUserId }`. */
  drawingAdded: 'drawing:added',
  /** Desenho apagado: `{ id, byUserId }`. */
  drawingRemoved: 'drawing:removed',
  /** O Mestre trocou/ajustou o mapa de fundo ou a grade: `{ background, showGrid, byUserId }`. */
  sceneChanged: 'board:scene',
  /** O Mestre limpou todos os desenhos. */
  drawingsCleared: 'drawing:cleared',
  /** Mensagem nova no chat (texto ou rolagem): `{ message }`. */
  chatMessage: 'chat:message',
  /** Ficha de um personagem mudou (inventário, rolagens prontas): `{ characterId }`. */
  sheetChanged: 'sheet:changed',
  /** Conteúdos mudaram: cada um busca de novo a própria lista (`GET /tables/:id/contents`). */
  contentsChanged: 'contents:changed',
  /** Entrada do registro da aventura nova ou editada: `{ entry, byUserId }`. */
  journalSaved: 'journal:saved',
  /** Entrada do registro apagada: `{ id, byUserId }`. */
  journalRemoved: 'journal:removed',
  /** A mesa foi excluída ou o usuário foi removido dela. */
  closed: 'table:closed',
  /** Quem está com a mesa aberta agora: `{ userIds }`. */
  presence: 'presence',
} as const

export interface BoardDrawingPayload {
  id: number
  shape: string
  color: string
  width: number
  points: number[]
  authorId: number
}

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

  private emit(tableId: number, event: string, payload: object) {
    this.server?.to(tableRoom(tableId)).emit(event, payload)
  }

  changed(tableId: number) {
    this.emit(tableId, TABLE_EVENTS.changed, { tableId })
  }

  sceneChanged(tableId: number, scene: BoardScene, byUserId: number) {
    this.emit(tableId, TABLE_EVENTS.sceneChanged, { ...scene, byUserId })
  }

  tokenAdded(tableId: number, token: BoardToken, byUserId: number) {
    void this.emitToken(tableId, TABLE_EVENTS.tokenAdded, token, byUserId)
  }

  tokenUpdated(tableId: number, token: BoardToken, byUserId: number) {
    void this.emitToken(tableId, TABLE_EVENTS.tokenUpdated, token, byUserId)
  }

  /**
   * Peça com Vida pública: um aviso para a sala toda. Com Vida secreta (criatura, NPC):
   * um aviso por conexão, cada um com o que pode ver (ver tokenForViewer).
   */
  private async emitToken(tableId: number, event: string, token: BoardToken, byUserId: number) {
    if (!this.server) return
    if (hpPublic(token)) return this.emit(tableId, event, { token, byUserId })
    try {
      const sockets = await this.server.in(tableRoom(tableId)).fetchSockets()
      for (const socket of sockets) {
        const viewer = { userId: Number(socket.data.userId), isMaster: socket.data.isMaster === true }
        socket.emit(event, { token: tokenForViewer(token, viewer), byUserId })
      }
    } catch (error) {
      this.logger.warn(`Falha ao avisar a mesa ${tableId}: ${(error as Error).message}`)
    }
  }

  tokensRemoved(tableId: number, ids: number[], byUserId: number) {
    if (ids.length) this.emit(tableId, TABLE_EVENTS.tokenRemoved, { ids, byUserId })
  }

  drawingAdded(tableId: number, drawing: BoardDrawingPayload, byUserId: number) {
    this.emit(tableId, TABLE_EVENTS.drawingAdded, { drawing, byUserId })
  }

  drawingRemoved(tableId: number, id: number, byUserId: number) {
    this.emit(tableId, TABLE_EVENTS.drawingRemoved, { id, byUserId })
  }

  drawingsCleared(tableId: number, byUserId: number) {
    this.emit(tableId, TABLE_EVENTS.drawingsCleared, { byUserId })
  }

  chatMessage(tableId: number, message: object) {
    this.emit(tableId, TABLE_EVENTS.chatMessage, { message })
  }

  contentsChanged(tableId: number) {
    this.emit(tableId, TABLE_EVENTS.contentsChanged, { tableId })
  }

  journalSaved(tableId: number, entry: object, byUserId: number) {
    this.emit(tableId, TABLE_EVENTS.journalSaved, { entry, byUserId })
  }

  journalRemoved(tableId: number, id: number, byUserId: number) {
    this.emit(tableId, TABLE_EVENTS.journalRemoved, { id, byUserId })
  }

  sheetChanged(tableId: number, characterId: number, byUserId: number) {
    this.emit(tableId, TABLE_EVENTS.sheetChanged, { characterId, byUserId })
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
