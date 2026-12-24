import { Injectable, Logger } from '@nestjs/common'
import type { Namespace } from 'socket.io'
import { type BoardScene, type BoardToken, type BoardViewer, hpPublic, tokenForViewer } from '../board.mapper'
import type { RulerLine } from '../domain/ruler'
import { audienceIncludes, type SceneAudience } from '../domain/scene-rules'

export type { SceneAudience }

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
  /** O Mestre trocou/ajustou o mapa de fundo, a grade ou a névoa de uma cena: `{ sceneId, background, showGrid, fog, byUserId }`. */
  sceneChanged: 'board:scene',
  /**
   * O Mestre levou jogadores para uma cena (ou todos, com "Mostrar a todos"): `{ sceneId, userIds }`.
   * Quem está em `userIds` recarrega a mesa; o Mestre atualiza a lista de cenas.
   */
  sceneActivated: 'scene:activated',
  /** O Mestre limpou os desenhos de uma cena: `{ sceneId, byUserId }`. */
  drawingsCleared: 'drawing:cleared',
  /** O Mestre desfez a limpeza: `{ sceneId, drawings, byUserId }` (a lista inteira da cena). */
  drawingsRestored: 'drawing:restored',
  /** Batalha da cena começou, mudou (vez, rodada, fila) ou terminou: `{ sceneId, combat | null, byUserId }`. */
  combatChanged: 'combat:changed',
  /** Régua de alguém (não é salva): `{ id, userId, ruler }`; `ruler: null` = parou de medir. `id` = a conexão. */
  ruler: 'ruler',
  /** Mensagem nova no chat (texto ou rolagem): `{ message }`. */
  chatMessage: 'chat:message',
  /** Ficha de um personagem mudou (na mesa ou na tela do personagem): `{ characterId, byUserId, fromEditor? }`. */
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
  sceneId: number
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

  /** Aviso para a sala toda ou, se nem todos os jogadores estão na cena, só para o Mestre e quem está nela. */
  private emitScoped(tableId: number, audience: SceneAudience, event: string, payload: object) {
    if (audience === 'all') return this.emit(tableId, event, payload)
    void this.eachSocket(tableId, (socket, viewer) => {
      if (audienceIncludes(audience, viewer)) socket.emit(event, payload)
    })
  }

  private async eachSocket(tableId: number, fn: (socket: { id: string; emit: (event: string, payload: object) => void }, viewer: BoardViewer) => void) {
    if (!this.server) return
    try {
      const sockets = await this.server.in(tableRoom(tableId)).fetchSockets()
      for (const socket of sockets) fn(socket, { userId: Number(socket.data.userId), isMaster: socket.data.isMaster === true })
    } catch (err) {
      this.logger.warn(`Falha ao avisar a mesa ${tableId}: ${String(err)}`)
    }
  }

  sceneChanged(tableId: number, scene: BoardScene, byUserId: number, audience: SceneAudience = 'all') {
    this.emitScoped(tableId, audience, TABLE_EVENTS.sceneChanged, { ...scene, byUserId })
  }

  sceneActivated(tableId: number, sceneId: number, userIds: number[]) {
    this.emit(tableId, TABLE_EVENTS.sceneActivated, { sceneId, userIds })
  }

  tokenAdded(tableId: number, token: BoardToken, byUserId: number, audience: SceneAudience = 'all') {
    void this.emitToken(tableId, TABLE_EVENTS.tokenAdded, token, byUserId, audience)
  }

  tokenUpdated(tableId: number, token: BoardToken, byUserId: number, audience: SceneAudience = 'all') {
    void this.emitToken(tableId, TABLE_EVENTS.tokenUpdated, token, byUserId, audience)
  }

  /**
   * Peça com Vida pública numa cena em que estão todos: um aviso para a sala toda. Com Vida
   * secreta (criatura, NPC) ou numa cena só de alguns: um aviso por conexão, cada um com o
   * que pode ver (ver tokenForViewer), e só para o Mestre e quem está na cena.
   */
  private async emitToken(tableId: number, event: string, token: BoardToken, byUserId: number, audience: SceneAudience) {
    if (!this.server) return
    if (audience === 'all' && hpPublic(token)) return this.emit(tableId, event, { token, byUserId })
    await this.eachSocket(tableId, (socket, viewer) => {
      if (!audienceIncludes(audience, viewer)) return
      socket.emit(event, { token: tokenForViewer(token, viewer), byUserId })
    })
  }

  tokensRemoved(tableId: number, ids: number[], byUserId: number) {
    if (ids.length) this.emit(tableId, TABLE_EVENTS.tokenRemoved, { ids, byUserId })
  }

  drawingAdded(tableId: number, drawing: BoardDrawingPayload, byUserId: number, audience: SceneAudience = 'all') {
    this.emitScoped(tableId, audience, TABLE_EVENTS.drawingAdded, { drawing, byUserId })
  }

  drawingRemoved(tableId: number, id: number, byUserId: number) {
    this.emit(tableId, TABLE_EVENTS.drawingRemoved, { id, byUserId })
  }

  drawingsCleared(tableId: number, sceneId: number, byUserId: number, audience: SceneAudience = 'all') {
    this.emitScoped(tableId, audience, TABLE_EVENTS.drawingsCleared, { sceneId, byUserId })
  }

  drawingsRestored(tableId: number, sceneId: number, drawings: BoardDrawingPayload[], byUserId: number, audience: SceneAudience = 'all') {
    this.emitScoped(tableId, audience, TABLE_EVENTS.drawingsRestored, { sceneId, drawings, byUserId })
  }

  /**
   * Régua de quem está medindo, para os outros da mesa (não volta para a própria conexão).
   * Só para o Mestre e quem está na cena da régua.
   */
  ruler(tableId: number, from: { id: string; userId: number }, ruler: RulerLine | null, audience: SceneAudience = 'all') {
    if (!this.server) return
    const payload = { id: from.id, userId: from.userId, ruler }
    if (audience === 'all') {
      this.server.to(tableRoom(tableId)).except(from.id).emit(TABLE_EVENTS.ruler, payload)
      return
    }
    void this.eachSocket(tableId, (socket, viewer) => {
      if (audienceIncludes(audience, viewer) && socket.id !== from.id) socket.emit(TABLE_EVENTS.ruler, payload)
    })
  }

  combatChanged(tableId: number, sceneId: number, combat: object | null, byUserId: number, audience: SceneAudience = 'all') {
    this.emitScoped(tableId, audience, TABLE_EVENTS.combatChanged, { sceneId, combat, byUserId })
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

  /**
   * `fromEditor`: a ficha foi salva na tela do personagem (fora da mesa). Aí quem salvou também
   * recarrega (a mesa pode estar aberta noutra aba ou aparelho); na mesa, quem mudou já vê a mudança.
   */
  sheetChanged(tableId: number, characterId: number, byUserId: number, fromEditor = false) {
    this.emit(tableId, TABLE_EVENTS.sheetChanged, fromEditor ? { characterId, byUserId, fromEditor } : { characterId, byUserId })
  }

  /**
   * Criatura do bestiário ou NPC salvos (ou excluídos) fora da mesa: o Mestre recarrega a ficha e as
   * listas deles. Vai só o id (a ficha continua só com o Mestre, em /creatures e /npcs).
   */
  pieceSheetChanged(tableId: number, piece: { creatureId: number } | { npcId: number }, byUserId: number) {
    this.emit(tableId, TABLE_EVENTS.sheetChanged, { ...piece, byUserId, fromEditor: true })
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
    const userIds = [...(await this.onlineUserIds(tableId))]
    this.server.to(tableRoom(tableId)).emit(TABLE_EVENTS.presence, { userIds })
  }

  /** Quem está com a mesa aberta agora (a iniciativa espera por essas pessoas). */
  async onlineUserIds(tableId: number): Promise<Set<number>> {
    if (!this.server) return new Set()
    const sockets = await this.server.in(tableRoom(tableId)).fetchSockets()
    return new Set(sockets.map((s) => s.data.userId as number))
  }
}
