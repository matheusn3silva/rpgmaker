import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsIn, IsOptional, ValidateNested } from 'class-validator'
import { SKILL_TARGET_ROLLS, type SkillTargetRoll } from '../domain/skill-targeting'
import { AddEffectDto } from './combat-input.dto'

/**
 * Alvos e efeito da habilidade (`domain/skill-targeting.ts`): o que o dado faz em cada alvo e o
 * efeito pronto posto neles. Vale para as habilidades do personagem e as das classes.
 */
export class SkillTargetingDto {
  /** O dado da habilidade tira Vida (`DANO`), devolve Vida (`CURA`) ou só aparece no chat (`NENHUM`). */
  @ApiProperty({ enum: SKILL_TARGET_ROLLS })
  @IsIn(SKILL_TARGET_ROLLS as unknown as string[], { message: 'Escolha o que o dado faz nos alvos: dano, cura ou nada' })
  roll: SkillTargetRoll

  /** Efeito posto em cada alvo (`null` = nenhum). As mesmas regras do efeito da aba Combate. */
  @ApiPropertyOptional({ type: AddEffectDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => AddEffectDto)
  effect?: AddEffectDto | null

  /** Efeito do uso aprimorado, quando é outro (`null` = o aprimorado põe o mesmo `effect`). */
  @ApiPropertyOptional({ type: AddEffectDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => AddEffectDto)
  upgradeEffect?: AddEffectDto | null
}
