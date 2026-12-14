import { ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { SKILL_RESOURCE_COST_MAX } from '../../systems/domain/skill-resource'
import { SkillTargetingDto } from '../../tables/dto/skill-targeting.dto'
import { SKILL_TYPES, type SkillTypeKey } from '../domain/skill-types'

const SKILL_REQUIRED_MESSAGE = 'Nome e descrição são obrigatórios'
const RESOURCE_COST_MESSAGE = `O custo do Recurso deve ficar entre 0 e ${SKILL_RESOURCE_COST_MAX}`

/** Habilidade própria do personagem. */
export class CreateSkillDto {
  /** Ativa (ação, movimento, reação ou ação bônus) ou Passiva. Sem ele: Ativa (ação). */
  @IsOptional()
  @IsIn(SKILL_TYPES as unknown as string[], { message: 'Tipo de habilidade inválido' })
  type?: SkillTypeKey

  @Trim()
  @IsString({ message: SKILL_REQUIRED_MESSAGE })
  @IsNotEmpty({ message: SKILL_REQUIRED_MESSAGE })
  @MaxLength(100, { message: 'O nome deve ter no máximo 100 caracteres' })
  name: string

  @Trim()
  @IsString({ message: SKILL_REQUIRED_MESSAGE })
  @IsNotEmpty({ message: SKILL_REQUIRED_MESSAGE })
  description: string

  /** Custo em Centelha */
  @IsOptional()
  @IsInt({ message: 'Custo inválido' })
  @Min(0, { message: 'O custo não pode ser negativo' })
  sparkCost?: number

  /** Efeito ao aprimorar com Brasa */
  @IsOptional()
  @Trim()
  @IsString()
  upgradeDescription?: string

  /** Custo em Brasa do aprimoramento */
  @IsOptional()
  @IsInt({ message: 'Custo inválido' })
  @Min(0, { message: 'O custo não pode ser negativo' })
  emberCost?: number

  /** Fora do RPG Maker: o Recurso da ficha do sistema que a habilidade gasta (id do campo; vazio = nenhum). */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString({ message: 'Recurso inválido' })
  @MaxLength(40, { message: 'Recurso inválido' })
  resourceField?: string | null

  /** Quanto do Recurso a habilidade gasta na mesa (0 a 99). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: RESOURCE_COST_MESSAGE })
  @Min(0, { message: RESOURCE_COST_MESSAGE })
  @Max(SKILL_RESOURCE_COST_MAX, { message: RESOURCE_COST_MESSAGE })
  resourceCost?: number

  /** Alvos e efeito na mesa (`null` = sem alvos: só a rolagem no chat). */
  @ApiPropertyOptional({ type: SkillTargetingDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => SkillTargetingDto)
  targeting?: SkillTargetingDto | null
}

/** Na edição todos os campos são opcionais; só os enviados são alterados. */
export class UpdateSkillDto extends PartialType(CreateSkillDto) {}
