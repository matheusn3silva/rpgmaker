import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { canEditJournalEntry, JOURNAL_LIMITS } from './domain/journal-rules'
import type { CreateJournalEntryDto, UpdateJournalEntryDto } from './dto/journal-input.dto'
import { TableEvents } from './realtime/table-events'
import { TableAccess } from './table-access.service'

const ENTRY_NOT_FOUND = 'Entrada não encontrada'
const NOT_YOURS = 'Só quem escreveu ou o Mestre pode mudar esta entrada'

const ENTRY_INCLUDE = { author: { select: { id: true, name: true } } } satisfies Prisma.TableJournalEntryInclude
type EntryRow = Prisma.TableJournalEntryGetPayload<{ include: typeof ENTRY_INCLUDE }>

/**
 * Registro da aventura: todo membro lê e escreve; o autor ou o Mestre editam e apagam.
 * Como todos os membros veem tudo, os avisos em tempo real levam a entrada inteira.
 */
@Injectable()
export class TableJournalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: TableAccess,
    private readonly events: TableEvents,
  ) {}

  /** Mais recentes primeiro, de `JOURNAL_LIMITS.page` em `JOURNAL_LIMITS.page` (`before` = página anterior). */
  async list(userId: number, tableId: number, before?: number) {
    await this.access.membership(userId, tableId)
    const rows = await this.prisma.tableJournalEntry.findMany({
      where: { tableId, ...(before ? { id: { lt: before } } : {}) },
      orderBy: { id: 'desc' },
      take: JOURNAL_LIMITS.page,
      include: ENTRY_INCLUDE,
    })
    return rows.map(toJournalEntry)
  }

  async create(userId: number, tableId: number, dto: CreateJournalEntryDto) {
    await this.access.membership(userId, tableId)
    const count = await this.prisma.tableJournalEntry.count({ where: { tableId } })
    if (count >= JOURNAL_LIMITS.perTable) throw new BadRequestException(`Cada mesa pode ter até ${JOURNAL_LIMITS.perTable} entradas no registro`)
    const row = await this.prisma.tableJournalEntry.create({
      data: { tableId, authorId: userId, title: dto.title, body: dto.body },
      include: ENTRY_INCLUDE,
    })
    const entry = toJournalEntry(row)
    this.events.journalSaved(tableId, entry, userId)
    return entry
  }

  async update(userId: number, tableId: number, entryId: number, dto: UpdateJournalEntryDto) {
    await this.editable(userId, tableId, entryId)
    const row = await this.prisma.tableJournalEntry.update({
      where: { id: entryId },
      data: { title: dto.title, body: dto.body },
      include: ENTRY_INCLUDE,
    })
    const entry = toJournalEntry(row)
    this.events.journalSaved(tableId, entry, userId)
    return entry
  }

  async remove(userId: number, tableId: number, entryId: number) {
    await this.editable(userId, tableId, entryId)
    await this.prisma.tableJournalEntry.delete({ where: { id: entryId } })
    this.events.journalRemoved(tableId, entryId, userId)
  }

  /** A entrada existe nesta mesa e o usuário pode mudá-la (autor ou Mestre). */
  private async editable(userId: number, tableId: number, entryId: number) {
    const me = await this.access.membership(userId, tableId)
    const row = await this.prisma.tableJournalEntry.findFirst({ where: { id: entryId, tableId }, select: { authorId: true } })
    if (!row) throw new NotFoundException(ENTRY_NOT_FOUND)
    if (!canEditJournalEntry(row, { userId, isMaster: me.role === 'MESTRE' })) throw new ForbiddenException(NOT_YOURS)
  }
}

export type JournalEntry = ReturnType<typeof toJournalEntry>

export function toJournalEntry(row: EntryRow) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    authorId: row.authorId,
    authorName: row.author?.name ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
