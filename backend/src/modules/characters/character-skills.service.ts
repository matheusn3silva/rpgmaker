import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { CharactersService } from './characters.service'
import { DEFAULT_SKILL_TYPE } from './domain/skill-types'
import type { CreateSkillDto, UpdateSkillDto } from './dto/skill-input.dto'

/** Habilidades próprias do personagem (CharacterSkill): o jogador escolhe o tipo. */
@Injectable()
export class CharacterSkillsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly characters: CharactersService,
  ) {}

  async create(userId: number, characterId: number, dto: CreateSkillDto) {
    await this.characters.assertOwnership(userId, characterId)

    return this.prisma.characterSkill.create({
      data: {
        characterId,
        type: dto.type ?? DEFAULT_SKILL_TYPE,
        name: dto.name,
        description: dto.description,
        sparkCost: dto.sparkCost ?? 0,
        emberCost: dto.emberCost ?? 0,
        upgradeDescription: dto.upgradeDescription || null,
      },
    })
  }

  async update(userId: number, characterId: number, skillId: number, dto: UpdateSkillDto) {
    await this.characters.assertOwnership(userId, characterId)
    await this.assertSkillBelongsToCharacter(skillId, characterId)

    return this.prisma.characterSkill.update({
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
      },
    })
  }

  async remove(userId: number, characterId: number, skillId: number): Promise<void> {
    await this.characters.assertOwnership(userId, characterId)
    await this.assertSkillBelongsToCharacter(skillId, characterId)
    await this.prisma.characterSkill.delete({ where: { id: skillId } })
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
