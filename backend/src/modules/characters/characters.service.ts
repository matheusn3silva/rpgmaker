import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { CharacterMapper, SUMMARY_INCLUDE, toCharacterSummary } from './character.mapper'
import type { CharacterInputDto } from './dto/character-input.dto'
import { calculatedStatus } from './domain/derived-stats'
import { systemSheetData, usableSystemId } from '../systems/system-access'
import { readSheetFields, readSheetValues } from '../systems/domain/sheet-template'
import { hasPart, readBaseParts, readLifeField } from '../systems/domain/base-parts'
import { TableEvents } from '../tables/realtime/table-events'
import { TableSheetSync } from '../tables/table-sheet-sync.service'
import { sheetWorldId } from '../worlds/world-access'
import { ClassPolicy } from '../classes/domain/class-rules'
import { masterIdsOf } from '../classes/class-access'
import { readSparkAttribute, sparkFormulaLabel, type SparkAttribute } from './domain/spark-calculator'
import { characterListWhere, type CharacterListFilter } from './domain/list-filter'

const DETAIL_INCLUDE = {
  attributes: true,
  status: true,
  skills: true,
  proficiencies: { include: { proficiency: true } },
  class: { select: { name: true, archetype: true, sparkAttribute: true } },
  system: { select: { id: true, name: true, key: true, sheetFields: true, baseParts: true, lifeField: true } },
  world: { select: { id: true, name: true } },
} satisfies Prisma.CharacterInclude

export const CHARACTER_NOT_FOUND = 'Personagem não encontrado'

@Injectable()
export class CharactersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tableEvents: TableEvents,
    private readonly sheetSync: TableSheetSync,
  ) {}

  async list(userId: number, page: number, limit: number, filter: CharacterListFilter = {}) {
    const where = characterListWhere(userId, filter)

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
    const baseParts = readBaseParts(character.system.baseParts)
    const sparkAttribute = hasPart(baseParts, 'ARQUETIPO') ? readSparkAttribute(character.class?.sparkAttribute) : null
    // Campos "achatados" da classe mantidos por compatibilidade com o frontend
    return {
      ...character,
      /** O sistema com os campos próprios da ficha e as partes da ficha base que ele usa. */
      system: { ...character.system, sheetFields, baseParts, lifeField: readLifeField(sheetFields, baseParts, character.system.lifeField) },
      /** Valores só dos campos que o sistema tem hoje. */
      systemSheet: readSheetValues(sheetFields, character.systemSheet),
      class_name: character.class?.name ?? null,
      archetype: character.class?.archetype ?? null,
      /** RPG Maker: atributo da Centelha da classe (CON, DES ou INT). */
      sparkAttribute,
      sparkFormula: sparkAttribute ? sparkFormulaLabel(sparkAttribute) : null,
    }
  }

  async create(userId: number, input: CharacterInputDto): Promise<{ id: number }> {
    const systemId = await usableSystemId(this.prisma, userId, input.systemId, { forSheet: true })
    const { dto, sparkAttribute } = await this.withClass(userId, systemId, input)
    const systemSheet = await systemSheetData(this.prisma, systemId, dto.systemSheet ?? {})
    const worldId = (await sheetWorldId(this.prisma, userId, input.worldId)) ?? null

    // Uma única operação aninhada = atômica (antes as perícias eram gravadas depois, fora de transação)
    const character = await this.withFriendlyErrors(() =>
      this.prisma.character.create({
        data: {
          userId,
          systemId,
          systemSheet,
          worldId,
          ...CharacterMapper.toCharacterData(dto),
          attributes: { create: CharacterMapper.toAttributes(dto) },
          status: { create: CharacterMapper.toStatus(dto, sparkAttribute) },
          proficiencies: {
            createMany: { data: CharacterMapper.uniqueProficiencies(dto.proficiencies) },
          },
        },
        select: { id: true },
      }),
    )

    return { id: character.id }
  }

  async update(userId: number, id: number, input: CharacterInputDto): Promise<void> {
    const current = await this.prisma.character.findFirst({
      where: { id, userId },
      select: { systemId: true, worldId: true, classId: true, status: { select: { vitality: true, spark: true, embers: true, soul: true, movement: true } } },
    })
    if (!current) throw new NotFoundException(CHARACTER_NOT_FOUND)
    // Trocar de sistema exige um que o usuário possa usar; manter o mesmo sempre vale (mesmo que tenha virado privado)
    const systemId =
      input.systemId === undefined || input.systemId === current.systemId
        ? current.systemId
        : await usableSystemId(this.prisma, userId, input.systemId, { forSheet: true })
    const { dto, sparkAttribute } = await this.withClass(userId, systemId, input, current.classId)
    // Manter o mundo sempre vale; trocar exige um seu ou o de uma mesa onde joga
    const worldId = await sheetWorldId(this.prisma, userId, input.worldId, current.worldId)

    const systemSheet = dto.systemSheet === undefined ? undefined : await systemSheetData(this.prisma, systemId, dto.systemSheet)
    const attributes = CharacterMapper.toAttributes(dto)
    // Depois da criação, mudar os atributos não recalcula os status: o que não veio continua como está.
    // Só a Centelha e a Brasa de quem ganhou uma classe agora (antes não tinha) saem do cálculo.
    const calculated = calculatedStatus(sparkAttribute, attributes)
    const base = current.status
      ? { ...current.status, ...(current.classId === null && sparkAttribute ? { spark: calculated.spark, embers: calculated.embers } : {}) }
      : calculated
    const status = CharacterMapper.toStatus(dto, sparkAttribute, base)

    await this.withFriendlyErrors(() =>
      this.prisma.$transaction([
        this.prisma.character.update({
          where: { id },
          data: {
            ...CharacterMapper.toCharacterData(dto),
            systemId,
            systemSheet,
            worldId,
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
    // Nome, Grau, classe e máximos aparecem nas peças; o resto, na Ficha da mesa
    await this.sheetSync.characterSaved(id, userId, { tokens: true })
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
    await this.sheetSync.characterSaved(id, userId, { tokens: true })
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

  /**
   * Classe da ficha: do sistema dela e que o usuário pode usar (oficial, sua, pública ou de um
   * Mestre de uma mesa onde joga); manter a atual sempre pode. No RPG Maker (o Arquétipo) a
   * classe é obrigatória e dá o atributo da Centelha; nos outros sistemas é opcional, não há
   * Centelha nem Brasa, e uma classe de outro sistema é descartada (como antes, quando esses
   * sistemas não guardavam classe).
   */
  private async withClass(
    userId: number,
    systemId: number,
    dto: CharacterInputDto,
    currentClassId: number | null = null,
  ): Promise<{ dto: CharacterInputDto; sparkAttribute: SparkAttribute | null }> {
    const system = await this.prisma.rpgSystem.findUniqueOrThrow({ where: { id: systemId }, select: { baseParts: true } })
    const usesSpark = hasPart(readBaseParts(system.baseParts), 'ARQUETIPO')
    if (!dto.classId) {
      if (usesSpark) throw new BadRequestException('Escolha a classe')
      return { dto: { ...dto, classId: null }, sparkAttribute: null }
    }
    const rpgClass = await this.prisma.rPGClass.findUnique({
      where: { id: dto.classId },
      select: { systemId: true, ownerId: true, isPublic: true, sparkAttribute: true },
    })
    if (!rpgClass || rpgClass.systemId !== systemId) {
      if (!usesSpark) return { dto: { ...dto, classId: null }, sparkAttribute: null }
      throw new BadRequestException('Escolha uma classe do sistema da ficha')
    }
    const keeping = dto.classId === currentClassId
    if (!keeping && !ClassPolicy.canUse(rpgClass, userId) && !ClassPolicy.canUse(rpgClass, userId, await masterIdsOf(this.prisma, userId))) {
      throw new BadRequestException('Escolha uma classe que você possa usar')
    }
    return { dto, sparkAttribute: usesSpark ? readSparkAttribute(rpgClass.sparkAttribute) : null }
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
