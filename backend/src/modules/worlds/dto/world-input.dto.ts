import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { WORLD_LIMITS } from '../domain/world-policy'

export class CreateWorldDto {
  @Trim()
  @IsString({ message: 'Dê um nome ao mundo' })
  @IsNotEmpty({ message: 'Dê um nome ao mundo' })
  @MaxLength(WORLD_LIMITS.name, { message: `O nome deve ter no máximo ${WORLD_LIMITS.name} caracteres` })
  name: string

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Descrição inválida' })
  @MaxLength(WORLD_LIMITS.description, { message: `A descrição deve ter no máximo ${WORLD_LIMITS.description} caracteres` })
  description?: string

  /** Livro do mundo em Markdown. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Livro do mundo inválido' })
  @MaxLength(WORLD_LIMITS.lore, { message: `O livro do mundo deve ter no máximo ${WORLD_LIMITS.lore} caracteres` })
  lore?: string
}

/** Edição (dono): só os campos enviados mudam. */
export class UpdateWorldDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Dê um nome ao mundo' })
  @IsNotEmpty({ message: 'Dê um nome ao mundo' })
  @MaxLength(WORLD_LIMITS.name, { message: `O nome deve ter no máximo ${WORLD_LIMITS.name} caracteres` })
  name?: string

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Descrição inválida' })
  @MaxLength(WORLD_LIMITS.description, { message: `A descrição deve ter no máximo ${WORLD_LIMITS.description} caracteres` })
  description?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Livro do mundo inválido' })
  @MaxLength(WORLD_LIMITS.lore, { message: `O livro do mundo deve ter no máximo ${WORLD_LIMITS.lore} caracteres` })
  lore?: string
}
