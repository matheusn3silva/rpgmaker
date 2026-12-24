import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { StorageService, type UploadedImage } from '../storage/storage.service'
import { TableEvents } from '../tables/realtime/table-events'
import { TableSheetSync } from '../tables/table-sheet-sync.service'
import { readSheetFields, readSheetValues } from '../systems/domain/sheet-template'
import { systemSheetData, usableSystemId } from '../systems/system-access'
import { ownedWorldId } from '../worlds/world-access'
import { DEFAULT_NPC_CATEGORY, DEFAULT_NPC_DEXTERITY, DEFAULT_NPC_MAX_HP, NPC_ENTITY_LIMITS } from './domain/npc-rules'
import { normalizeNpcSheet, npcSheetOf, pickSheetFields, type NpcSheet } from './domain/npc-sheet'
import type { CreateNpcDto, UpdateNpcDto } from './dto/npc-input.dto'
import { NPC_INCLUDE, toNpc } from './npc.mapper'

export const NPC_NOT_FOUND = 'NPC não encontrado'

/** NPCs de cada Mestre: só o dono vê e mexe (os jogadores veem só a peça na mesa). */
@Injectable()
export class NpcsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly events: TableEvents,
    private readonly sheetSync: TableSheetSync,
  ) {}

  async list(userId: number) {
    const rows = await this.prisma.npc.findMany({
      where: { ownerId: userId },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      include: NPC_INCLUDE,
    })
    return rows.map(toNpc)
  }

  async findOne(userId: number, id: number) {
    const row = await this.prisma.npc.findFirst({ where: { id, ownerId: userId }, include: NPC_INCLUDE })
    if (!row) throw new NotFoundException(NPC_NOT_FOUND)
    return toNpc(row)
  }

  async create(userId: number, dto: CreateNpcDto) {
    const count = await this.prisma.npc.count({ where: { ownerId: userId } })
    if (count >= NPC_ENTITY_LIMITS.perUser) {
      throw new BadRequestException(`Você pode ter até ${NPC_ENTITY_LIMITS.perUser} NPCs`)
    }
    const worldId = (await ownedWorldId(this.prisma, userId, dto.worldId)) ?? null
    const systemId = await usableSystemId(this.prisma, userId, dto.systemId, { forSheet: true })
    const systemSheet = await systemSheetData(this.prisma, systemId, dto.systemSheet ?? {}, { npc: true })
    const row = await this.prisma.npc.create({
      data: {
        ownerId: userId,
        worldId,
        systemId,
        systemSheet,
        name: dto.name,
        occupation: dto.occupation ?? '',
        personality: dto.personality ?? '',
        maxHp: dto.maxHp ?? DEFAULT_NPC_MAX_HP,
        movement: dto.movement ?? null,
        dexterity: dto.dexterity ?? DEFAULT_NPC_DEXTERITY,
        category: dto.category ?? DEFAULT_NPC_CATEGORY,
        sheet: sheetJson(pickSheetFields(dto)),
      },
      include: NPC_INCLUDE,
    })
    return toNpc(row)
  }

  /**
   * O que não veio no pedido continua como estava. As peças já colocadas acompanham (nome, Vida e
   * DES; a ficha, a imagem e os Pulsos vêm daqui; `TableSheetSync.pieceSaved`). Trocar o tipo
   * descarta o que o novo tipo não tem.
   * Trocar o sistema guarda só os valores que a ficha de NPC do novo sistema também tem.
   */
  async update(userId: number, id: number, dto: UpdateNpcDto) {
    const current = await this.prisma.npc.findFirst({ where: { id, ownerId: userId } })
    if (!current) throw new NotFoundException(NPC_NOT_FOUND)
    const worldId = await ownedWorldId(this.prisma, userId, dto.worldId, current.worldId)
    const systemId =
      dto.systemId === undefined || dto.systemId === current.systemId
        ? current.systemId
        : await usableSystemId(this.prisma, userId, dto.systemId, { forSheet: true })
    const row = await this.prisma.npc.update({
      where: { id },
      data: {
        worldId,
        systemId,
        systemSheet: await this.systemSheet(systemId, current, dto.systemSheet),
        name: dto.name,
        occupation: dto.occupation,
        personality: dto.personality,
        maxHp: dto.maxHp,
        movement: dto.movement,
        dexterity: dto.dexterity,
        category: dto.category,
        sheet: sheetJson({ ...npcSheetOf(current.sheet), ...pickSheetFields(dto) }),
      },
      include: NPC_INCLUDE,
    })
    await this.sheetSync.pieceSaved('npc', id, userId, { oldName: current.name, name: row.name, maxHp: row.maxHp, dexterity: row.dexterity })
    return toNpc(row)
  }

  /** As peças continuam no tabuleiro, só perdem a imagem e a ficha. */
  async remove(userId: number, id: number) {
    await this.owned(userId, id)
    const tables = await this.tablesUsing(id)
    await this.prisma.npc.delete({ where: { id } })
    tables.forEach((tableId) => this.events.changed(tableId))
    await this.sheetSync.pieceRemoved('npc', id, userId, tables)
  }

  async uploadImage(userId: number, id: number, file: UploadedImage) {
    await this.owned(userId, id)
    const imageUrl = await this.storage.uploadNpcImage(userId, id, file)
    return this.setImage(userId, id, imageUrl)
  }

  async removeImage(userId: number, id: number) {
    await this.owned(userId, id)
    return this.setImage(userId, id, null)
  }

  /** A imagem aparece nas peças: vão de novo para as mesas com este NPC. */
  private async setImage(userId: number, id: number, imageUrl: string | null) {
    const row = await this.prisma.npc.update({ where: { id }, data: { imageUrl }, include: NPC_INCLUDE })
    await this.sheetSync.pieceSaved('npc', id, userId, null)
    return toNpc(row)
  }

  /** Valores da ficha de NPC do sistema: os enviados (conferidos) ou, ao trocar de sistema, os que ainda valem. */
  private async systemSheet(
    systemId: number,
    current: { systemId: number; systemSheet: Prisma.JsonValue },
    input: Record<string, unknown> | undefined,
  ): Promise<Prisma.InputJsonValue | undefined> {
    if (input !== undefined) return systemSheetData(this.prisma, systemId, input, { npc: true })
    if (systemId === current.systemId) return undefined
    const system = await this.prisma.rpgSystem.findUniqueOrThrow({ where: { id: systemId }, select: { npcFields: true } })
    return readSheetValues(readSheetFields(system.npcFields), current.systemSheet) as Prisma.InputJsonValue
  }

  private async tablesUsing(npcId: number): Promise<number[]> {
    const rows = await this.prisma.tableToken.findMany({ where: { npcId }, distinct: ['tableId'], select: { tableId: true } })
    return rows.map((r) => r.tableId)
  }

  private async owned(userId: number, id: number) {
    const found = await this.prisma.npc.count({ where: { id, ownerId: userId } })
    if (!found) throw new NotFoundException(NPC_NOT_FOUND)
  }
}

/** Ficha coerente com o tipo, pronta para o banco. */
function sheetJson(sheet: Partial<NpcSheet>): Prisma.InputJsonValue {
  return normalizeNpcSheet(sheet) as unknown as Prisma.InputJsonValue
}
