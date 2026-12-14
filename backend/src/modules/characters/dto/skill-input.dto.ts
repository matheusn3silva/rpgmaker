import { PartialType } from '@nestjs/swagger'
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { SKILL_TYPES, type SkillTypeKey } from '../domain/skill-types'

const SKILL_REQUIRED_MESSAGE = 'Nome e descrição são obrigatórios'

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
}

/** Na edição todos os campos são opcionais; só os enviados são alterados. */
export class UpdateSkillDto extends PartialType(CreateSkillDto) {}
