import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { TableSheetSync } from '../tables/table-sheet-sync.service'
import { normalizeSkillResource, systemSkillResources } from '../systems/domain/skill-resource'
import { normalizeSkillTargeting } from '../tables/domain/skill-targeting'
import { targetingJson } from '../tables/skill-targeting-json'
import { CharactersService } from './characters.service'
import { DEFAULT_SKILL_TYPE } from './domain/skill-types'
import type { CreateSkillDto, UpdateSkillDto } from './dto/skill-input.dto'

/**
 * Habilidades próprias do personagem (CharacterSkill): o jogador escolhe o tipo. No RPG Maker
 * elas custam Centelha (e Brasa ao aprimorar); nos outros sistemas, podem gastar um Recurso da
 * ficha do sistema (Mana, Energia…). Com alvos (`targeting`), o uso na mesa afeta as peças
 * escolhidas (`tables/domain/skill-targeting.ts`).
 */
@Injectable()
export class CharacterSkillsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly characters: CharactersService,
    private readonly sheetSync: TableSheetSync,
  ) {}

  async create(userId: number, characterId: number, dto: CreateSkillDto) {
    await this.characters.assertOwnership(userId, characterId)
    const type = dto.type ?? DEFAULT_SKILL_TYPE

    const skill = await this.prisma.characterSkill.create({
      data: {
        characterId,
        type,
        name: dto.name,
        description: dto.description,
        sparkCost: dto.sparkCost ?? 0,
        emberCost: dto.emberCost ?? 0,
        upgradeDescription: dto.upgradeDescription || null,
        targeting: targetingJson(normalizeSkillTargeting(dto.targeting, type)),
        ...(await this.resourceOf(characterId, { ...dto, type })),
      },
    })
    await this.changed(userId, characterId)
    return skill
  }

  async update(userId: number, characterId: number, skillId: number, dto: UpdateSkillDto) {
    await this.characters.assertOwnership(userId, characterId)
    const current = await this.prisma.characterSkill.findFirst({
      where: { id: skillId, characterId },
      select: { type: true, resourceField: true, resourceCost: true, targeting: true },
    })
    // Proteção contra IDOR: ser dono do personagem da URL não basta, a habilidade também precisa ser dele
    if (!current) throw new NotFoundException('Habilidade não encontrada')
    // O Recurso é conferido de novo se ele, o custo ou o tipo mudarem (a passiva não gasta nada)
    const resourceChanged = dto.resourceField !== undefined || dto.resourceCost !== undefined || dto.type !== undefined
    const resource = resourceChanged
      ? await this.resourceOf(characterId, {
          type: dto.type ?? current.type,
          resourceField: dto.resourceField !== undefined ? dto.resourceField : current.resourceField,
          resourceCost: dto.resourceCost ?? current.resourceCost,
        })
      : {}
    // Os alvos são conferidos de novo se eles ou o tipo mudarem (a passiva não tem alvos)
    const targeting =
      dto.targeting !== undefined || dto.type !== undefined
        ? { targeting: targetingJson(normalizeSkillTargeting(dto.targeting !== undefined ? dto.targeting : current.targeting, dto.type ?? current.type)) }
        : {}

    const skill = await this.prisma.characterSkill.update({
      where: { id: skillId },
      data: {
        type: dto.type,
        name: dto.name,
        description: dto.description,
        sparkCost: dto.sparkCost,
        emberCost: dto.emberCost,
        ...(dto.upgradeDescription !== undefined
          ? { upgradeDescription: dto.upgradeDescription || null }
          : {}),
        ...resource,
        ...targeting,
      },
    })
    await this.changed(userId, characterId)
    return skill
  }

  async remove(userId: number, characterId: number, skillId: number): Promise<void> {
    await this.characters.assertOwnership(userId, characterId)
    await this.assertSkillBelongsToCharacter(skillId, characterId)
    await this.prisma.characterSkill.delete({ where: { id: skillId } })
    await this.changed(userId, characterId)
  }

  /** As habilidades ficam só na Ficha da mesa (não na peça): avisa só a ficha. */
  private changed(userId: number, characterId: number) {
    return this.sheetSync.characterSaved(characterId, userId, { tokens: false })
  }

  /** Recurso que a habilidade gasta, conferido contra a ficha do sistema do personagem (400 se não existir). */
  private async resourceOf(characterId: number, input: { type: string; resourceField?: string | null; resourceCost?: number | null }) {
    const { system } = await this.prisma.character.findUniqueOrThrow({
      where: { id: characterId },
      select: { system: { select: { baseParts: true, sheetFields: true, lifeField: true } } },
    })
    const result = normalizeSkillResource(input, systemSkillResources(system))
    if (!result.ok) throw new BadRequestException(result.error)
    return result.value
  }

  /**
   * Proteção contra IDOR (corrigida na Fase 1): ser dono do personagem da URL
   * não basta — a habilidade também precisa ser DESSE personagem.
   */
  private async assertSkillBelongsToCharacter(skillId: number, characterId: number) {
    const skill = await this.prisma.characterSkill.findFirst({
      where: { id: skillId, characterId },
      select: { id: true },
    })
    if (!skill) throw new NotFoundException('Habilidade não encontrada')
  }
}
