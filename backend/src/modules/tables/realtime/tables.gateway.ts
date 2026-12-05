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
import { TableEvents, tableRoom } from './table-events'

interface SocketData {
  userId: number
  tableId?: number
  /** Mestre da mesa aberta (recebe a Vida das criaturas e NPCs). */
  isMaster?: boolean
}

/**
 * Tempo real da Mesa (namespace `/tables`).
 *
 * Os comandos (mover peça, escolher personagem…) continuam na API REST, que
 * valida e salva; o gateway só autentica a conexão pelo mesmo cookie do login,
 * coloca o usuário na sala da mesa (se for membro) e repassa os avisos.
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
    const { tableId } = socket.data as SocketData
    if (tableId) await this.events.presence(tableId).catch(() => undefined)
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
    await socket.leave(tableRoom(tableId))
    data.tableId = undefined
    data.isMaster = undefined
    await this.events.presence(tableId).catch((err) => this.logger.warn(String(err)))
    return { ok: true }
  }
}
