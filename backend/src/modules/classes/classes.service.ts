import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { TableEvents } from '../tables/realtime/table-events'
import { usableSystemId } from '../systems/system-access'
import type { SparkAttribute } from '../characters/domain/spark-calculator'
import { CLASS_LIMITS, CLASS_NOT_FOUND, ClassPolicy, copyClassName, normalizeClassSkills, type ClassSkillInput } from './domain/class-rules'
import { masterIdsOf, usableClassWhere } from './class-access'
import { systemSkillResources } from '../systems/domain/skill-resource'
import { normalizeSkillTargeting } from '../tables/domain/skill-targeting'
import { targetingJson } from '../tables/skill-targeting-json'
import { CLASS_DETAIL_INCLUDE, CLASS_INCLUDE, systemUsesSpark, toClassDetail, toClassSummary, type ClassDetailRow } from './class.mapper'
import type { CreateClassDto, UpdateClassDto } from './dto/class-input.dto'

/** Ordem da lista: as oficiais, as suas e as outras (por nome). */
const GROUP_ORDER = (c: { official: boolean; isMine: boolean }) => (c.official ? 0 : c.isMine ? 1 : 2)

/**
 * Classes de personagem: as 3 oficiais do RPG Maker e as criadas pelos usuários
 * (regras em `domain/class-rules.ts`).
 */
@Injectable()
export class ClassesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: TableEvents,
  ) {}

  /** Classes que o usuário pode usar (de um sistema, se pedido). */
  async list(userId: number, systemId?: number) {
    const masterIds = await masterIdsOf(this.prisma, userId)
    const rows = await this.prisma.rPGClass.findMany({
      where: { AND: [usableClassWhere(userId, masterIds), systemId ? { systemId } : {}] },
      include: CLASS_INCLUDE,
      orderBy: { name: 'asc' },
      take: 500,
    })
    return rows
      .map((row) => toClassSummary(row, userId))
      .sort((a, b) => GROUP_ORDER(a) - GROUP_ORDER(b) || a.name.localeCompare(b.name, 'pt-BR'))
  }

  async findOne(userId: number, id: number) {
    return toClassDetail(await this.viewable(userId, id), userId)
  }

  async create(userId: number, dto: CreateClassDto) {
    await this.checkQuota(userId)
    const systemId = await usableSystemId(this.prisma, userId, dto.systemId, { forSheet: true })
    const system = await this.prisma.rpgSystem.findUniqueOrThrow({ where: { id: systemId }, select: { baseParts: true, sheetFields: true, lifeField: true } })
    const usesSpark = systemUsesSpark(system)
    const row = await this.prisma.rPGClass.create({
      data: {
        name: dto.name,
        description: dto.description ?? '',
        sparkAttribute: usesSpark ? requiredSparkAttribute(dto.sparkAttribute) : null,
        isPublic: dto.isPublic ?? false,
        systemId,
        ownerId: userId,
        skills: { create: skillsData(dto.skills ?? [], system) },
      },
      include: CLASS_DETAIL_INCLUDE,
    })
    return toClassDetail(row, userId)
  }

  async update(userId: number, id: number, dto: UpdateClassDto) {
    const current = await this.editable(userId, id)
    const usesSpark = systemUsesSpark(current.system)
    const skills = dto.skills ? skillsData(dto.skills, current.system) : undefined
    const row = await this.prisma.$transaction(async (tx) => {
      // A lista enviada substitui as habilidades (os nomes são únicos na classe)
      if (skills) await tx.skill.deleteMany({ where: { classId: id } })
      return tx.rPGClass.update({
        where: { id },
        data: {
          name: dto.name,
          description: dto.description,
          isPublic: dto.isPublic,
          sparkAttribute: usesSpark ? dto.sparkAttribute : undefined,
          ...(skills && { skills: { create: skills } }),
        },
        include: CLASS_DETAIL_INCLUDE,
      })
    })
    await this.notifySheets(userId, id)
    return toClassDetail(row, userId)
  }

  async remove(userId: number, id: number) {
    await this.editable(userId, id)
    const sheets = await this.prisma.character.count({ where: { classId: id } })
    if (sheets) {
      throw new ConflictException(
        sheets === 1
          ? 'Esta classe está em 1 ficha de personagem. Troque a classe dela antes de excluir.'
          : `Esta classe está em ${sheets} fichas de personagem. Troque a classe delas antes de excluir.`,
      )
    }
    await this.prisma.rPGClass.delete({ where: { id } })
  }

  /** Cópia privada de uma classe que o usuário pode ver (para adaptar), no mesmo sistema. */
  async copy(userId: number, id: number) {
    const source = await this.viewable(userId, id)
    await this.checkQuota(userId)
    const systemId = await usableSystemId(this.prisma, userId, source.systemId, { forSheet: true })
    const row = await this.prisma.rPGClass.create({
      data: {
        name: copyClassName(source.name),
        description: source.description,
        sparkAttribute: source.sparkAttribute,
        isPublic: false,
        systemId,
        ownerId: userId,
        skills: {
          create: source.skills.map((s) => ({
            name: s.name,
            type: s.type,
            description: s.description,
            sparkCost: s.sparkCost,
            upgradeDescription: s.upgradeDescription,
            emberCost: s.emberCost,
            resourceField: s.resourceField,
            resourceCost: s.resourceCost,
            targeting: targetingJson(normalizeSkillTargeting(s.targeting, s.type)),
          })),
        },
      },
      include: CLASS_DETAIL_INCLUDE,
    })
    return toClassDetail(row, userId)
  }

  // ── Checagens ─────────────────────────────────────────────

  /**
   * Quem não pode ver recebe 404 (não revela que a classe existe). Vê quem pode usar e quem
   * tem uma ficha com ela (mesmo que tenha virado privada depois).
   */
  private async viewable(userId: number, id: number): Promise<ClassDetailRow> {
    const row = await this.prisma.rPGClass.findUnique({ where: { id }, include: CLASS_DETAIL_INCLUDE })
    if (!row) throw new NotFoundException(CLASS_NOT_FOUND)
    if (ClassPolicy.canUse(row, userId)) return row
    if (ClassPolicy.canUse(row, userId, await masterIdsOf(this.prisma, userId))) return row
    const inMySheet = await this.prisma.character.count({ where: { classId: id, userId } })
    if (!inMySheet) throw new NotFoundException(CLASS_NOT_FOUND)
    return row
  }

  private async editable(userId: number, id: number): Promise<ClassDetailRow> {
    const row = await this.viewable(userId, id)
    if (ClassPolicy.isOfficial(row)) throw new ForbiddenException('As classes oficiais não podem ser editadas. Faça uma cópia para adaptar.')
    if (!ClassPolicy.canEdit(row, userId)) throw new ForbiddenException('Só quem criou a classe pode alterá-la')
    return row
  }

  private async checkQuota(userId: number) {
    const count = await this.prisma.rPGClass.count({ where: { ownerId: userId } })
    if (count >= CLASS_LIMITS.perUser) throw new BadRequestException(`Você pode ter até ${CLASS_LIMITS.perUser} classes`)
  }

  /** As mesas com peças de fichas desta classe recarregam a ficha aberta (habilidades da classe). */
  private async notifySheets(userId: number, classId: number) {
    const tokens = await this.prisma.tableToken.findMany({
      where: { characterId: { not: null }, character: { classId } },
      select: { tableId: true, characterId: true },
      distinct: ['tableId', 'characterId'],
    })
    for (const t of tokens) this.events.sheetChanged(t.tableId, t.characterId!, userId)
  }
}

function requiredSparkAttribute(value: SparkAttribute | undefined): SparkAttribute {
  if (!value) throw new BadRequestException('Escolha o atributo da Centelha: CON, DES ou INT')
  return value
}

/** Habilidades conferidas contra o sistema da classe: Centelha e Brasa no RPG Maker, Recursos da ficha nos outros. */
function skillsData(input: ClassSkillInput[], system: { baseParts: unknown; sheetFields: unknown; lifeField: unknown }) {
  const resources = systemSkillResources(system)
  const result = normalizeClassSkills(input, resources === null, resources ?? [])
  if (!result.ok) throw new BadRequestException(result.error)
  return result.value.map((skill) => ({ ...skill, targeting: targetingJson(skill.targeting) }))
}
