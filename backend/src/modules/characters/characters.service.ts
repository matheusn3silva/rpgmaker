import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { CharacterMapper, SUMMARY_INCLUDE, toCharacterSummary } from './character.mapper'
import type { CharacterInputDto } from './dto/character-input.dto'
import { npcOf, type CharacterKind } from './domain/npc-sheet'
import { systemSheetData, usableSystemId } from '../systems/system-access'
import { readSheetFields, readSheetValues } from '../systems/domain/sheet-template'
import { TableEvents } from '../tables/realtime/table-events'

const DETAIL_INCLUDE = {
  attributes: true,
  status: true,
  skills: true,
  proficiencies: { include: { proficiency: true } },
  class: { select: { name: true, archetype: true, sparkFormula: true } },
  system: { select: { id: true, name: true, key: true, sheetFields: true } },
} satisfies Prisma.CharacterInclude

export const CHARACTER_NOT_FOUND = 'Personagem não encontrado'

@Injectable()
export class CharactersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tableEvents: TableEvents,
  ) {}

  async list(userId: number, page: number, limit: number, filter: { kind?: CharacterKind; systemId?: number } = {}) {
    const where = { userId, ...(filter.kind && { kind: filter.kind }), ...(filter.systemId && { systemId: filter.systemId }) }

    const [total, characters] = await Promise.all([
      this.prisma.character.count({ where }),
      this.prisma.character.findMany({
        where,
        include: SUMMARY_INCLUDE,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ])

    return {
      data: characters.map(toCharacterSummary),
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    }
  }

  async findOne(userId: number, id: number) {
    const character = await this.prisma.character.findFirst({
      where: { id, userId },
      include: DETAIL_INCLUDE,
    })

    if (!character) throw new NotFoundException(CHARACTER_NOT_FOUND)

    const sheetFields = readSheetFields(character.system.sheetFields)
    // Campos "achatados" da classe mantidos por compatibilidade com o frontend
    return {
      ...character,
      /** O sistema com os campos próprios da ficha (vazio = só a ficha base). */
      system: { ...character.system, sheetFields },
      /** Valores só dos campos que o sistema tem hoje. */
      systemSheet: readSheetValues(sheetFields, character.systemSheet),
      npc: npcOf(character.kind, character.npc),
      class_name: character.class.name,
      archetype: character.class.archetype,
      sparkFormula: character.class.sparkFormula,
    }
  }

  async create(userId: number, dto: CharacterInputDto): Promise<{ id: number }> {
    const archetype = await this.getArchetypeOrThrow(dto.classId)
    const systemId = await usableSystemId(this.prisma, userId, dto.systemId, { forSheet: true })
    const systemSheet = await systemSheetData(this.prisma, systemId, dto.systemSheet ?? {})

    // Uma única operação aninhada = atômica (antes as perícias eram gravadas depois, fora de transação)
    const character = await this.withFriendlyErrors(() =>
      this.prisma.character.create({
        data: {
          userId,
          systemId,
          systemSheet,
          ...CharacterMapper.toCharacterData(dto),
          attributes: { create: CharacterMapper.toAttributes(dto) },
          status: { create: CharacterMapper.toStatus(dto, archetype) },
          proficiencies: {
            createMany: { data: CharacterMapper.uniqueProficiencies(dto.proficiencies) },
          },
        },
        select: { id: true },
      }),
    )

    return { id: character.id }
  }

  async update(userId: number, id: number, dto: CharacterInputDto): Promise<void> {
    const current = await this.prisma.character.findFirst({ where: { id, userId }, select: { systemId: true } })
    if (!current) throw new NotFoundException(CHARACTER_NOT_FOUND)
    const archetype = await this.getArchetypeOrThrow(dto.classId)
    // Trocar de sistema exige um que o usuário possa usar; manter o mesmo sempre vale (mesmo que tenha virado privado)
    const systemId =
      dto.systemId === undefined || dto.systemId === current.systemId ? current.systemId : await usableSystemId(this.prisma, userId, dto.systemId, { forSheet: true })

    const systemSheet = dto.systemSheet === undefined ? undefined : await systemSheetData(this.prisma, systemId, dto.systemSheet)
    const attributes = CharacterMapper.toAttributes(dto)
    const status = CharacterMapper.toStatus(dto, archetype)

    await this.withFriendlyErrors(() =>
      this.prisma.$transaction([
        this.prisma.character.update({
          where: { id },
          data: {
            ...CharacterMapper.toCharacterData(dto),
            systemId,
            systemSheet,
            attributes: { upsert: { create: attributes, update: attributes } },
            status: { upsert: { create: status, update: status } },
          },
        }),
        ...CharacterMapper.uniqueProficiencies(dto.proficiencies).map((p) =>
          this.prisma.characterProficiency.upsert({
            where: { characterId_proficiencyId: { characterId: id, proficiencyId: p.proficiencyId } },
            update: { value: p.value },
            create: { characterId: id, proficiencyId: p.proficiencyId, value: p.value },
          }),
        ),
      ]),
    )
  }

  async remove(userId: number, id: number): Promise<void> {
    // As peças do personagem saem junto (cascade): guarda onde estavam para avisar as mesas abertas
    const tokens = await this.prisma.tableToken.findMany({ where: { characterId: id, character: { userId } }, select: { id: true, tableId: true } })
    const { count } = await this.prisma.character.deleteMany({ where: { id, userId } })
    if (count === 0) throw new NotFoundException(CHARACTER_NOT_FOUND)
    for (const [tableId, ids] of groupTokenIdsByTable(tokens)) this.tableEvents.tokensRemoved(tableId, ids, userId)
  }

  async updatePhotoUrl(userId: number, id: number, photoUrl: string): Promise<string> {
    await this.assertOwnership(userId, id)
    const character = await this.prisma.character.update({
      where: { id },
      data: { photoUrl },
      select: { photoUrl: true },
    })
    return character.photoUrl!
  }

  /** Lança 404 se o personagem não existir ou não pertencer ao usuário. */
  async assertOwnership(userId: number, id: number): Promise<void> {
    const character = await this.prisma.character.findFirst({
      where: { id, userId },
      select: { id: true },
    })
    if (!character) throw new NotFoundException(CHARACTER_NOT_FOUND)
  }

  private async getArchetypeOrThrow(classId: number) {
    const rpgClass = await this.prisma.rPGClass.findUnique({
      where: { id: classId },
      select: { archetype: true },
    })
    if (!rpgClass) throw new BadRequestException('Classe inválida')
    return rpgClass.archetype
  }

  /** Converte erro de chave estrangeira (ex.: perícia inexistente) em 400 em vez de 500. */
  private async withFriendlyErrors<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation()
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new BadRequestException('Perícia inválida')
      }
      throw error
    }
  }
}

/** { id, tableId }[] → mesa → ids das peças. */
export function groupTokenIdsByTable(tokens: { id: number; tableId: number }[]): Map<number, number[]> {
  const byTable = new Map<number, number[]>()
  for (const t of tokens) byTable.set(t.tableId, [...(byTable.get(t.tableId) ?? []), t.id])
  return byTable
}
