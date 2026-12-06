import { Logger } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets'
import type { Namespace, Socket } from 'socket.io'
import { AUTH_COOKIE } from '../../../common/auth/jwt-auth.guard'
import type { JwtPayload } from '../../../common/auth/authenticated-user'
import { readCookie } from '../../../common/auth/cookies'
import { PrismaService } from '../../../prisma/prisma.service'
import { parseRuler } from '../domain/ruler'
import { placeOf, sceneAudience, type SceneAudience } from '../domain/scene-rules'
import { TableEvents, tableRoom } from './table-events'

interface SocketData {
  userId: number
  tableId?: number
  /** Mestre da mesa aberta (recebe a Vida das criaturas e NPCs). */
  isMaster?: boolean
  /** Está medindo com a régua (ao sair, os outros precisam apagar a linha). */
  measuring?: boolean
  /** Cena da régua e quem a vê (calculado ao começar a medir, não a cada movimento). */
  rulerScene?: { sceneId: number; audience: SceneAudience | null }
}

/**
 * Tempo real da Mesa (namespace `/tables`).
 *
 * Os comandos (mover peça, escolher personagem…) continuam na API REST, que
 * valida e salva; o gateway só autentica a conexão pelo mesmo cookie do login,
 * coloca o usuário na sala da mesa (se for membro) e repassa os avisos.
 * A exceção é a régua: ela não é salva, então vai direto de uma conexão para as outras.
 */
@WebSocketGateway({ namespace: '/tables' })
export class TablesGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(TablesGateway.name)

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly events: TableEvents,
  ) {}

  afterInit(server: Namespace) {
    this.events.attach(server)
  }

  handleConnection(socket: Socket) {
    const token = readCookie(socket.handshake.headers.cookie, AUTH_COOKIE)
    try {
      if (!token) throw new Error('sem cookie')
      const payload = this.jwt.verify<JwtPayload>(token)
      ;(socket.data as SocketData).userId = payload.id
    } catch {
      socket.emit('exception', { message: 'Não autenticado' })
      socket.disconnect(true)
    }
  }

  async handleDisconnect(socket: Socket) {
    const data = socket.data as SocketData
    if (!data.tableId) return
    this.stopMeasuring(socket, data.tableId)
    await this.events.presence(data.tableId).catch(() => undefined)
  }

  /**
   * Régua (como no Owlbear): `{ ruler: { sceneId, from, to } }` enquanto mede, `{ ruler: null }` ao soltar.
   * Vai para o Mestre e para quem está na cena da régua. O jogador só mede na cena dele.
   */
  @SubscribeMessage('ruler:move')
  async ruler(@ConnectedSocket() socket: Socket, @MessageBody() body: unknown) {
    const data = socket.data as SocketData
    const ruler = parseRuler(body)
    if (!data.tableId || ruler === undefined) return
    if (ruler === null) return this.stopMeasuring(socket, data.tableId)
    if (!data.measuring || data.rulerScene?.sceneId !== ruler.sceneId) {
      data.rulerScene = { sceneId: ruler.sceneId, audience: await this.rulerAudience(data, ruler.sceneId) }
    }
    const audience = data.rulerScene.audience
    if (!audience) return
    data.measuring = true
    this.events.ruler(data.tableId, { id: socket.id, userId: data.userId }, ruler, audience)
  }

  /** Quem vê a régua desta cena; `null` = o jogador não está nela (não mede). */
  private async rulerAudience(data: SocketData, sceneId: number): Promise<SceneAudience | null> {
    const table = await this.prisma.gameTable.findUnique({
      where: { id: data.tableId },
      select: { activeSceneId: true, members: { where: { role: 'JOGADOR' }, select: { userId: true, sceneId: true } } },
    })
    if (!table?.activeSceneId) return null
    const main = table.activeSceneId
    if (!data.isMaster) {
      const me = table.members.find((m) => m.userId === data.userId)
      if (!me || placeOf(me, main) !== sceneId) return null
    }
    return sceneAudience(table.members, main, sceneId)
  }

  /** Apaga a régua desta conexão para os outros (soltou, fechou a mesa ou caiu). */
  private stopMeasuring(socket: Socket, tableId: number) {
    const data = socket.data as SocketData
    if (!data.measuring) return
    data.measuring = false
    this.events.ruler(tableId, { id: socket.id, userId: data.userId }, null)
  }

  /** Abre a mesa: entra na sala dela (só membros). Resposta via ack. */
  @SubscribeMessage('table:watch')
  async watch(@ConnectedSocket() socket: Socket, @MessageBody() body: unknown) {
    const data = socket.data as SocketData
    const tableId = Number((body as { tableId?: unknown } | null)?.tableId)
    if (!Number.isInteger(tableId) || tableId < 1) return { ok: false, message: 'Mesa inválida' }

    const member = await this.prisma.tableMember.findUnique({
      where: { tableId_userId: { tableId, userId: data.userId } },
      select: { role: true },
    })
    if (!member) return { ok: false, message: 'Mesa não encontrada' }

    // Uma mesa aberta por conexão: sai da anterior, se houver.
    if (data.tableId && data.tableId !== tableId) await this.unwatch(socket)
    await socket.join(tableRoom(tableId))
    data.tableId = tableId
    data.isMaster = member.role === 'MESTRE'
    await this.events.presence(tableId)
    return { ok: true }
  }

  @SubscribeMessage('table:unwatch')
  async unwatch(@ConnectedSocket() socket: Socket) {
    const data = socket.data as SocketData
    if (!data.tableId) return { ok: true }
    const tableId = data.tableId
    this.stopMeasuring(socket, tableId)
    await socket.leave(tableRoom(tableId))
    data.tableId = undefined
    data.isMaster = undefined
    await this.events.presence(tableId).catch((err) => this.logger.warn(String(err)))
    return { ok: true }
  }
}
