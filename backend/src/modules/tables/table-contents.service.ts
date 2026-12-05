import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import type { TableContent } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import type { UploadedImage } from '../storage/storage.service'
import { StorageService } from '../storage/storage.service'
import { CONTENT_LIMITS, canSeeContent, nextRevealedAt, normalizeSharedWith } from './domain/content-rules'
import type { CreateContentDto, UpdateContentDto } from './dto/content-input.dto'
import { TableEvents } from './realtime/table-events'
import { TableAccess } from './table-access.service'

const CONTENT_NOT_FOUND = 'Conteúdo não encontrado'

/**
 * Conteúdos da mesa (textos e imagens do Mestre). Só o Mestre cria, edita e revela;
 * cada jogador recebe só o que foi revelado para todos ou para ele.
 * Os avisos em tempo real (`contents:changed`) não levam dados: cada um busca de novo
 * a própria lista, então nada escondido vaza pelo WebSocket.
 */
@Injectable()
export class TableContentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: TableAccess,
    private readonly storage: StorageService,
    private readonly events: TableEvents,
  ) {}

  async list(userId: number, tableId: number) {
    const me = await this.access.membership(userId, tableId)
    const viewer = { userId, isMaster: me.role === 'MESTRE' }
    const rows = await this.prisma.tableContent.findMany({
      where: { tableId },
      orderBy: viewer.isMaster ? [{ createdAt: 'desc' }] : [{ revealedAt: 'desc' }, { id: 'desc' }],
    })
    return rows.filter((c) => canSeeContent(c, viewer)).map((c) => toContent(c, viewer.isMaster))
  }

  async create(userId: number, tableId: number, dto: CreateContentDto) {
    await this.access.requireMaster(userId, tableId)
    const count = await this.prisma.tableContent.count({ where: { tableId } })
    if (count >= CONTENT_LIMITS.perTable) throw new BadRequestException(`Cada mesa pode ter até ${CONTENT_LIMITS.perTable} conteúdos`)
    const row = await this.prisma.tableContent.create({ data: { tableId, title: dto.title, body: dto.body ?? '' } })
    this.events.contentsChanged(tableId)
    return toContent(row, true)
  }

  async update(userId: number, tableId: number, contentId: number, dto: UpdateContentDto) {
    await this.access.requireMaster(userId, tableId)
    const current = await this.find(tableId, contentId)

    const visibility = dto.visibility ?? current.visibility
    let sharedWith = current.sharedWith
    if (dto.visibility !== undefined || dto.sharedWith !== undefined) {
      const players = await this.prisma.tableMember.findMany({ where: { tableId, role: 'JOGADOR' }, select: { userId: true } })
      sharedWith = normalizeSharedWith(visibility, dto.sharedWith ?? current.sharedWith, players.map((p) => p.userId))
      if (visibility === 'ESCOLHIDOS' && sharedWith.length === 0) throw new BadRequestException('Escolha pelo menos um jogador')
    }

    const row = await this.prisma.tableContent.update({
      where: { id: current.id },
      data: {
        title: dto.title,
        body: dto.body,
        visibility,
        sharedWith,
        revealedAt: nextRevealedAt(current, { visibility, sharedWith }, new Date()),
      },
    })
    this.events.contentsChanged(tableId)
    return toContent(row, true)
  }

  async remove(userId: number, tableId: number, contentId: number) {
    await this.access.requireMaster(userId, tableId)
    const current = await this.find(tableId, contentId)
    await this.prisma.tableContent.delete({ where: { id: current.id } })
    this.events.contentsChanged(tableId)
  }

  async uploadImage(userId: number, tableId: number, contentId: number, file: UploadedImage) {
    await this.access.requireMaster(userId, tableId)
    const current = await this.find(tableId, contentId)
    const imageUrl = await this.storage.uploadTableContentImage(tableId, current.id, file)
    const row = await this.prisma.tableContent.update({ where: { id: current.id }, data: { imageUrl } })
    this.events.contentsChanged(tableId)
    return toContent(row, true)
  }

  async removeImage(userId: number, tableId: number, contentId: number) {
    await this.access.requireMaster(userId, tableId)
    const current = await this.find(tableId, contentId)
    const row = await this.prisma.tableContent.update({ where: { id: current.id }, data: { imageUrl: null } })
    this.events.contentsChanged(tableId)
    return toContent(row, true)
  }

  private async find(tableId: number, contentId: number): Promise<TableContent> {
    const row = await this.prisma.tableContent.findFirst({ where: { id: contentId, tableId } })
    if (!row) throw new NotFoundException(CONTENT_NOT_FOUND)
    return row
  }
}

/** Como o frontend recebe. Quem mais vê (`sharedWith`) só vai para o Mestre. */
export function toContent(row: TableContent, forMaster: boolean) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    imageUrl: row.imageUrl,
    visibility: forMaster ? row.visibility : null,
    sharedWith: forMaster ? row.sharedWith : [],
    revealedAt: row.revealedAt,
    updatedAt: row.updatedAt,
  }
}
