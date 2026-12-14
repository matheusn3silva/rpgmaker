import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { TableEvents } from '../tables/realtime/table-events'
import { copyName, normalizeQuickRolls, SYSTEM_LIMITS, SystemPolicy } from './domain/system-policy'
import { normalizeSheetFields, readSheetFields, type SheetField } from './domain/sheet-template'
import { formulasError } from './domain/sheet-formula'
import {
  hasPart,
  normalizeBaseParts,
  normalizeInitiativeField,
  normalizeLifeField,
  readInitiativeField,
  readLifeField,
  userBaseParts,
  type BasePart,
} from './domain/base-parts'
import type { CreateSystemDto, UpdateSystemDto } from './dto/system-input.dto'
import { SYSTEM_INCLUDE, type SystemRow, toSystemDetail, toSystemSummary } from './system.mapper'

export const SYSTEM_NOT_FOUND = 'Sistema não encontrado'

type FieldInput = { id?: string; label: string; type: string; attribute?: string | null; formula?: string; columns?: unknown }

/** Ordem da lista: o oficial, os prontos, os seus e os da comunidade (por nome). */
const GROUP_ORDER = (s: { official: boolean; builtIn: boolean; isMine: boolean }) => (s.official ? 0 : s.builtIn ? 1 : s.isMine ? 2 : 3)

@Injectable()
export class SystemsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: TableEvents,
  ) {}

  /** Sistemas que o usuário pode ver e usar: o oficial, os seus e os públicos. */
  async list(userId: number) {
    const rows = await this.prisma.rpgSystem.findMany({
      where: { OR: [{ key: { not: null } }, { ownerId: userId }, { isPublic: true }] },
      include: SYSTEM_INCLUDE,
      orderBy: { name: 'asc' },
      take: 300,
    })
    return rows
      .map((row) => toSystemSummary(row, userId))
      .sort((a, b) => GROUP_ORDER(a) - GROUP_ORDER(b) || a.name.localeCompare(b.name, 'pt-BR'))
  }

  async findOne(userId: number, id: number) {
    return toSystemDetail(await this.viewable(userId, id), userId)
  }

  async create(userId: number, dto: CreateSystemDto) {
    await this.checkQuota(userId)
    const row = await this.prisma.rpgSystem.create({
      data: {
        name: dto.name,
        description: dto.description ?? '',
        rules: dto.rules ?? '',
        testRule: dto.testRule,
        quickRolls: this.quickRolls(dto.quickRolls ?? []),
        ...this.sheetShape(dto),
        isPublic: dto.isPublic ?? false,
        ownerId: userId,
      },
      include: SYSTEM_INCLUDE,
    })
    return toSystemDetail(row, userId)
  }

  async update(userId: number, id: number, dto: UpdateSystemDto) {
    const current = await this.editable(userId, id)
    const row = await this.prisma.rpgSystem.update({
      where: { id },
      data: {
        name: dto.name,
        description: dto.description,
        rules: dto.rules,
        testRule: dto.testRule,
        quickRolls: dto.quickRolls ? this.quickRolls(dto.quickRolls) : undefined,
        ...this.sheetShape(dto, current),
        isPublic: dto.isPublic,
      },
      include: SYSTEM_INCLUDE,
    })
    // As mesas que usam o sistema recarregam (nome, regra de teste, rolagens rápidas, campos da ficha)
    const tables = await this.prisma.gameTable.findMany({ where: { systemId: id }, select: { id: true } })
    for (const table of tables) this.events.changed(table.id)
    return toSystemDetail(row, userId)
  }

  async remove(userId: number, id: number) {
    await this.editable(userId, id)
    const inUse = await this.prisma.gameTable.count({ where: { systemId: id } })
    if (inUse) {
      throw new ConflictException(
        inUse === 1
          ? 'Este sistema está em uso em 1 mesa. Troque o sistema dela antes de excluir.'
          : `Este sistema está em uso em ${inUse} mesas. Troque o sistema delas antes de excluir.`,
      )
    }
    const sheets = await this.prisma.character.count({ where: { systemId: id } })
    if (sheets) {
      throw new ConflictException(
        sheets === 1
          ? 'Este sistema tem 1 ficha de personagem. Mude o sistema dela antes de excluir.'
          : `Este sistema tem ${sheets} fichas de personagem. Mude o sistema delas antes de excluir.`,
      )
    }
    const npcs = await this.prisma.npc.count({ where: { systemId: id } })
    if (npcs) {
      throw new ConflictException(
        npcs === 1
          ? 'Este sistema tem 1 NPC. Mude o sistema dele antes de excluir.'
          : `Este sistema tem ${npcs} NPCs. Mude o sistema deles antes de excluir.`,
      )
    }
    await this.prisma.rpgSystem.delete({ where: { id } })
  }

  /** Cópia privada de um sistema que o usuário pode ver (para adaptar). */
  async copy(userId: number, id: number) {
    const source = await this.viewable(userId, id)
    await this.checkQuota(userId)
    const row = await this.prisma.rpgSystem.create({
      data: {
        name: copyName(source.name),
        description: source.description,
        rules: source.rules,
        testRule: source.testRule,
        quickRolls: source.quickRolls ?? [],
        sheetFields: source.sheetFields ?? [],
        npcFields: source.npcFields ?? [],
        // A cópia do RPG Maker fica sem o Arquétipo (só o oficial tem); as classes oficiais não vão junto
        baseParts: userBaseParts(source.baseParts),
        lifeField: source.lifeField,
        initiativeField: source.initiativeField,
        isPublic: false,
        ownerId: userId,
      },
      include: SYSTEM_INCLUDE,
    })
    return toSystemDetail(row, userId)
  }

  // ── Checagens ─────────────────────────────────────────────

  /** Quem não pode ver recebe 404 (não revela que o sistema existe). */
  private async viewable(userId: number, id: number): Promise<SystemRow> {
    const row = await this.prisma.rpgSystem.findUnique({ where: { id }, include: SYSTEM_INCLUDE })
    if (!row) throw new NotFoundException(SYSTEM_NOT_FOUND)
    if (SystemPolicy.canUse(row, userId)) return row
    const usedInMyTable = await this.prisma.gameTable.count({ where: { systemId: id, members: { some: { userId } } } })
    if (!SystemPolicy.canView(row, userId, usedInMyTable > 0)) throw new NotFoundException(SYSTEM_NOT_FOUND)
    return row
  }

  private async editable(userId: number, id: number): Promise<SystemRow> {
    const row = await this.viewable(userId, id)
    if (SystemPolicy.isOfficial(row)) throw new ForbiddenException('O sistema oficial não pode ser editado. Faça uma cópia para adaptar.')
    if (SystemPolicy.isBuiltIn(row)) throw new ForbiddenException('Os sistemas prontos não podem ser editados. Faça uma cópia para adaptar.')
    if (!SystemPolicy.canEdit(row, userId)) throw new ForbiddenException('Só quem criou o sistema pode alterá-lo')
    return row
  }

  private async checkQuota(userId: number) {
    const count = await this.prisma.rpgSystem.count({ where: { ownerId: userId } })
    if (count >= SYSTEM_LIMITS.perUser) throw new BadRequestException(`Você pode ter até ${SYSTEM_LIMITS.perUser} sistemas`)
  }

  /**
   * Forma da ficha do sistema: campos próprios, partes da ficha base, o campo da Vida, o
   * atributo da iniciativa e a ficha de NPC. Na edição, o que não veio fica como estava; um campo de Vida ou
   * de iniciativa que deixou de valer (removido, trocado de tipo ou com os Atributos
   * ligados) cai sozinho, sem erro.
   */
  private sheetShape(
    dto: {
      sheetFields?: FieldInput[]
      npcFields?: FieldInput[]
      baseParts?: string[]
      lifeField?: string | null
      initiativeField?: string | null
    },
    current?: SystemRow,
  ): {
    sheetFields?: Prisma.InputJsonValue
    npcFields?: Prisma.InputJsonValue
    baseParts?: BasePart[]
    lifeField?: string | null
    initiativeField?: string | null
  } {
    let fields: SheetField[] = current ? readSheetFields(current.sheetFields) : []
    if (dto.sheetFields || !current) {
      const result = normalizeSheetFields(dto.sheetFields ?? [])
      if (!result.ok) throw new BadRequestException(result.error)
      fields = result.value
    }
    let parts: BasePart[] = current ? userBaseParts(current.baseParts) : userBaseParts()
    if (dto.baseParts) {
      const result = normalizeBaseParts(dto.baseParts)
      if (!result.ok) throw new BadRequestException(result.error)
      parts = result.value
    }
    // Fórmulas (Calculado e Rolagem): na ficha de personagem, {FOR}, {DES}… valem só com os Atributos
    if (dto.sheetFields || dto.baseParts || !current) {
      const error = formulasError(fields, { baseAttributes: hasPart(parts, 'ATRIBUTOS') })
      if (error) throw new BadRequestException(error)
    }
    let lifeField = readLifeField(fields, parts, current?.lifeField)
    if (dto.lifeField !== undefined) {
      const result = normalizeLifeField(fields, parts, dto.lifeField)
      if (!result.ok) throw new BadRequestException(result.error)
      lifeField = result.value
    }
    let initiativeField = readInitiativeField(fields, current?.initiativeField)
    if (dto.initiativeField !== undefined) {
      const result = normalizeInitiativeField(fields, dto.initiativeField)
      if (!result.ok) throw new BadRequestException(result.error)
      initiativeField = result.value
    }
    let npcFields: SheetField[] | undefined
    if (dto.npcFields || !current) {
      const result = normalizeSheetFields(dto.npcFields ?? [])
      if (!result.ok) throw new BadRequestException(`Ficha de NPC: ${result.error}`)
      npcFields = result.value
      const error = formulasError(npcFields, { baseAttributes: false })
      if (error) throw new BadRequestException(`Ficha de NPC: ${error}`)
    }
    return {
      ...((dto.sheetFields || !current) && { sheetFields: fields as unknown as Prisma.InputJsonValue }),
      ...(npcFields && { npcFields: npcFields as unknown as Prisma.InputJsonValue }),
      baseParts: parts,
      lifeField,
      initiativeField,
    }
  }

  private quickRolls(input: { name: string; formula: string }[]): Prisma.InputJsonValue {
    const result = normalizeQuickRolls(input)
    if (!result.ok) throw new BadRequestException(result.error)
    return result.rolls as unknown as Prisma.InputJsonValue
  }
}
