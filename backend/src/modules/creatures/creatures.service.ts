import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { StorageService, type UploadedImage } from '../storage/storage.service'
import { TableEvents } from '../tables/realtime/table-events'
import { CREATURE_INCLUDE, toCreature } from './creature.mapper'
import { CREATURE_LIMITS, DEFAULT_CREATURE_MAX_HP } from './domain/creature-rules'
import type { CreateCreatureDto, UpdateCreatureDto } from './dto/creature-input.dto'

export const CREATURE_NOT_FOUND = 'Criatura não encontrada no seu bestiário'

/** Bestiário de cada pessoa: só o dono vê e mexe. */
@Injectable()
export class CreaturesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly events: TableEvents,
  ) {}

  async list(userId: number) {
    const rows = await this.prisma.creature.findMany({
      where: { ownerId: userId },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      include: CREATURE_INCLUDE,
    })
    return rows.map(toCreature)
  }

  async findOne(userId: number, id: number) {
    const row = await this.prisma.creature.findFirst({ where: { id, ownerId: userId }, include: CREATURE_INCLUDE })
    if (!row) throw new NotFoundException(CREATURE_NOT_FOUND)
    return toCreature(row)
  }

  async create(userId: number, dto: CreateCreatureDto) {
    const count = await this.prisma.creature.count({ where: { ownerId: userId } })
    if (count >= CREATURE_LIMITS.perUser) {
      throw new BadRequestException(`Você pode ter até ${CREATURE_LIMITS.perUser} criaturas no bestiário`)
    }
    const row = await this.prisma.creature.create({
      data: { ownerId: userId, name: dto.name, maxHp: dto.maxHp ?? DEFAULT_CREATURE_MAX_HP, notes: dto.notes ?? '' },
      include: CREATURE_INCLUDE,
    })
    return toCreature(row)
  }

  /** As peças já colocadas ficam como estão (nome e Vida foram copiados). */
  async update(userId: number, id: number, dto: UpdateCreatureDto) {
    await this.owned(userId, id)
    const row = await this.prisma.creature.update({
      where: { id },
      data: { name: dto.name, maxHp: dto.maxHp, notes: dto.notes },
      include: CREATURE_INCLUDE,
    })
    return toCreature(row)
  }

  /** As peças continuam no tabuleiro, só perdem a imagem. */
  async remove(userId: number, id: number) {
    await this.owned(userId, id)
    const tables = await this.tablesUsing(id)
    await this.prisma.creature.delete({ where: { id } })
    tables.forEach((tableId) => this.events.changed(tableId))
  }

  async uploadImage(userId: number, id: number, file: UploadedImage) {
    await this.owned(userId, id)
    const imageUrl = await this.storage.uploadCreatureImage(userId, id, file)
    return this.setImage(id, imageUrl)
  }

  async removeImage(userId: number, id: number) {
    await this.owned(userId, id)
    return this.setImage(id, null)
  }

  /** A imagem aparece nas peças: as mesas com esta criatura recarregam. */
  private async setImage(id: number, imageUrl: string | null) {
    const row = await this.prisma.creature.update({ where: { id }, data: { imageUrl }, include: CREATURE_INCLUDE })
    for (const tableId of await this.tablesUsing(id)) this.events.changed(tableId)
    return toCreature(row)
  }

  private async tablesUsing(creatureId: number): Promise<number[]> {
    const rows = await this.prisma.tableToken.findMany({ where: { creatureId }, distinct: ['tableId'], select: { tableId: true } })
    return rows.map((r) => r.tableId)
  }

  private async owned(userId: number, id: number) {
    const found = await this.prisma.creature.count({ where: { id, ownerId: userId } })
    if (!found) throw new NotFoundException(CREATURE_NOT_FOUND)
  }
}
