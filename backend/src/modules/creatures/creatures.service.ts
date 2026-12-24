import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { StorageService, type UploadedImage } from '../storage/storage.service'
import { TableEvents } from '../tables/realtime/table-events'
import { TableSheetSync } from '../tables/table-sheet-sync.service'
import { CREATURE_INCLUDE, sheetOf, toCreature } from './creature.mapper'
import { CREATURE_LIMITS, DEFAULT_CREATURE_DEXTERITY, DEFAULT_CREATURE_MAX_HP } from './domain/creature-rules'
import { emptySheet, normalizeSheet, notesFor, type CreatureSheet } from './domain/creature-sheet'
import type { CreateCreatureDto, UpdateCreatureDto } from './dto/creature-input.dto'
import { ownedWorldId } from '../worlds/world-access'

export const CREATURE_NOT_FOUND = 'Criatura não encontrada no seu bestiário'

/** Bestiário de cada pessoa: só o dono vê e mexe. */
@Injectable()
export class CreaturesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly events: TableEvents,
    private readonly sheetSync: TableSheetSync,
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
    const sheet = { ...emptySheet(dto.kind), ...sheetFields(dto) }
    const worldId = (await ownedWorldId(this.prisma, userId, dto.worldId)) ?? null
    const row = await this.prisma.creature.create({
      data: {
        ownerId: userId,
        worldId,
        name: dto.name,
        maxHp: dto.maxHp ?? DEFAULT_CREATURE_MAX_HP,
        dexterity: dto.dexterity ?? DEFAULT_CREATURE_DEXTERITY,
        notes: notesFor(sheet.kind, dto.notes ?? ''),
        ...sheetData(sheet),
      },
      include: CREATURE_INCLUDE,
    })
    return toCreature(row)
  }

  /**
   * As peças já colocadas acompanham (nome, Vitalidade e DES; a ficha, a imagem e os Pulsos vêm daqui;
   * `TableSheetSync.pieceSaved`). Trocar o tipo descarta o que o novo tipo não tem
   * (`normalizeSheet`; as notas só ficam no Chefão).
   */
  async update(userId: number, id: number, dto: UpdateCreatureDto) {
    const current = await this.prisma.creature.findFirst({ where: { id, ownerId: userId } })
    if (!current) throw new NotFoundException(CREATURE_NOT_FOUND)
    const sheet = { ...sheetOf(current), ...sheetFields(dto) }
    const worldId = await ownedWorldId(this.prisma, userId, dto.worldId, current.worldId)
    const row = await this.prisma.creature.update({
      where: { id },
      data: { worldId, name: dto.name, maxHp: dto.maxHp, dexterity: dto.dexterity, notes: notesFor(sheet.kind, dto.notes ?? current.notes), ...sheetData(sheet) },
      include: CREATURE_INCLUDE,
    })
    await this.sheetSync.pieceSaved('creature', id, userId, { oldName: current.name, name: row.name, maxHp: row.maxHp, dexterity: row.dexterity })
    return toCreature(row)
  }

  /** As peças continuam no tabuleiro, só perdem a imagem. */
  async remove(userId: number, id: number) {
    await this.owned(userId, id)
    const tables = await this.tablesUsing(id)
    await this.prisma.creature.delete({ where: { id } })
    tables.forEach((tableId) => this.events.changed(tableId))
    await this.sheetSync.pieceRemoved('creature', id, userId, tables)
  }

  async uploadImage(userId: number, id: number, file: UploadedImage) {
    await this.owned(userId, id)
    const imageUrl = await this.storage.uploadCreatureImage(userId, id, file)
    return this.setImage(userId, id, imageUrl)
  }

  async removeImage(userId: number, id: number) {
    await this.owned(userId, id)
    return this.setImage(userId, id, null)
  }

  /** A imagem aparece nas peças: vão de novo para as mesas com esta criatura. */
  private async setImage(userId: number, id: number, imageUrl: string | null) {
    const row = await this.prisma.creature.update({ where: { id }, data: { imageUrl }, include: CREATURE_INCLUDE })
    await this.sheetSync.pieceSaved('creature', id, userId, null)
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

/** Só os campos da ficha que vieram no pedido (os outros ficam como estão). */
function sheetFields(dto: UpdateCreatureDto): Partial<CreatureSheet> {
  const keys = [
    'kind',
    'description',
    'storyRole',
    'physicalDefense',
    'supernaturalDefense',
    'movement',
    'hitValue',
    'pulses',
    'emberPulses',
    'attacks',
    'abilities',
    'effects',
  ] as const
  return Object.fromEntries(keys.filter((k) => dto[k] !== undefined).map((k) => [k, dto[k]])) as Partial<CreatureSheet>
}

/** Ficha coerente com o tipo, pronta para o banco. */
function sheetData(sheet: CreatureSheet) {
  const s = normalizeSheet(sheet)
  return {
    ...s,
    attacks: s.attacks as unknown as Prisma.InputJsonValue,
    abilities: s.abilities as unknown as Prisma.InputJsonValue,
    effects: s.effects as unknown as Prisma.InputJsonValue,
  }
}
