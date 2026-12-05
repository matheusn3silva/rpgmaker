import { ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { CREATURE_LIMITS } from '../domain/creature-rules'

export class CreateCreatureDto {
  @Trim()
  @IsString({ message: 'Dê um nome à criatura' })
  @IsNotEmpty({ message: 'Dê um nome à criatura' })
  @MaxLength(CREATURE_LIMITS.name, { message: `O nome deve ter no máximo ${CREATURE_LIMITS.name} caracteres` })
  name: string

  @ApiPropertyOptional({ minimum: CREATURE_LIMITS.minHp, maximum: CREATURE_LIMITS.maxHp })
  @IsOptional()
  @IsInt({ message: 'Vida inválida' })
  @Min(CREATURE_LIMITS.minHp, { message: 'A Vida precisa ser pelo menos 1' })
  @Max(CREATURE_LIMITS.maxHp, { message: 'Vida alta demais' })
  maxHp?: number

  /** Anotações em Markdown (ataques, defesa, comportamento). Só o dono vê. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Anotações inválidas' })
  @MaxLength(CREATURE_LIMITS.notes, { message: `As anotações devem ter no máximo ${CREATURE_LIMITS.notes} caracteres` })
  notes?: string
}

export class UpdateCreatureDto extends PartialType(CreateCreatureDto) {}
