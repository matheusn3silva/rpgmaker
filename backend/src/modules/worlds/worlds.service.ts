import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { TableEvents } from '../tables/realtime/table-events'
import { sortWorlds, WORLD_LIMITS, WORLD_NOT_FOUND, WorldPolicy } from './domain/world-policy'
import type { CreateWorldDto, UpdateWorldDto } from './dto/world-input.dto'
import { toWorldDetail, toWorldSummary, worldInclude, type WorldRow, type WorldTable } from './world.mapper'

@Injectable()
export class WorldsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: TableEvents,
  ) {}

  /** Os seus mundos e os das mesas onde você joga. */
  async list(userId: number) {
    const rows = await this.prisma.world.findMany({
      where: { OR: [{ ownerId: userId }, { tables: { some: { members: { some: { userId } } } } }] },
      include: worldInclude(userId),
      take: 300,
    })
    return sortWorlds(rows.map((row) => toWorldSummary(row, userId)))
  }

  async findOne(userId: number, id: number) {
    const row = await this.viewable(userId, id)
    return toWorldDetail(row, userId, await this.tablesOf(userId, id))
  }

  async create(userId: number, dto: CreateWorldDto) {
    const count = await this.prisma.world.count({ where: { ownerId: userId } })
    if (count >= WORLD_LIMITS.perUser) throw new BadRequestException(`Você pode ter até ${WORLD_LIMITS.perUser} mundos`)
    const row = await this.prisma.world.create({
      data: { name: dto.name, description: dto.description ?? '', lore: dto.lore ?? '', ownerId: userId },
      include: worldInclude(userId),
    })
    return toWorldDetail(row, userId, [])
  }

  async update(userId: number, id: number, dto: UpdateWorldDto) {
    await this.editable(userId, id)
    const row = await this.prisma.world.update({
      where: { id },
      data: { name: dto.name, description: dto.description, lore: dto.lore },
      include: worldInclude(userId),
    })
    await this.notifyTables(id) // o nome do mundo aparece na mesa
    return toWorldDetail(row, userId, await this.tablesOf(userId, id))
  }

  /** As mesas, as fichas e as criaturas continuam, só ficam sem mundo. */
  async remove(userId: number, id: number) {
    await this.editable(userId, id)
    const tables = await this.prisma.gameTable.findMany({ where: { worldId: id }, select: { id: true } })
    await this.prisma.world.delete({ where: { id } })
    for (const table of tables) this.events.changed(table.id)
  }

  // ── Checagens ─────────────────────────────────────────────

  /** Quem não pode ver recebe 404 (não revela que o mundo existe). */
  private async viewable(userId: number, id: number): Promise<WorldRow> {
    const row = await this.prisma.world.findUnique({ where: { id }, include: worldInclude(userId) })
    if (!row || !WorldPolicy.canView(row, userId, row._count.tables > 0)) throw new NotFoundException(WORLD_NOT_FOUND)
    return row
  }

  private async editable(userId: number, id: number): Promise<WorldRow> {
    const row = await this.viewable(userId, id)
    if (!WorldPolicy.canEdit(row, userId)) throw new ForbiddenException('Só quem criou o mundo pode alterá-lo')
    return row
  }

  private async tablesOf(userId: number, worldId: number): Promise<WorldTable[]> {
    const rows = await this.prisma.gameTable.findMany({
      where: { worldId, members: { some: { userId } } },
      orderBy: { updatedAt: 'desc' },
      include: {
        system: { select: { id: true, name: true } },
        members: { where: { userId }, select: { role: true } },
        _count: { select: { members: true } },
      },
    })
    return rows.map((t) => ({ id: t.id, name: t.name, role: t.members[0]!.role, system: t.system, memberCount: t._count.members }))
  }

  private async notifyTables(worldId: number) {
    const tables = await this.prisma.gameTable.findMany({ where: { worldId }, select: { id: true } })
    for (const table of tables) this.events.changed(table.id)
  }
}
