import { ApiPropertyOptional } from '@nestjs/swagger'
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator'
import type { ContentVisibility } from '@prisma/client'
import { Trim } from '../../../common/transformers/trim'
import { CONTENT_LIMITS, CONTENT_VISIBILITIES } from '../domain/content-rules'

export class CreateContentDto {
  @Trim()
  @IsString({ message: 'Dê um título ao conteúdo' })
  @IsNotEmpty({ message: 'Dê um título ao conteúdo' })
  @MaxLength(CONTENT_LIMITS.title, { message: `Título de até ${CONTENT_LIMITS.title} caracteres` })
  title: string

  @ApiPropertyOptional({ description: 'Texto em Markdown' })
  @IsOptional()
  @IsString({ message: 'Texto inválido' })
  @MaxLength(CONTENT_LIMITS.body, { message: `Texto de até ${CONTENT_LIMITS.body} caracteres` })
  body?: string
}

export class UpdateContentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Dê um título ao conteúdo' })
  @IsNotEmpty({ message: 'Dê um título ao conteúdo' })
  @MaxLength(CONTENT_LIMITS.title, { message: `Título de até ${CONTENT_LIMITS.title} caracteres` })
  title?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Texto inválido' })
  @MaxLength(CONTENT_LIMITS.body, { message: `Texto de até ${CONTENT_LIMITS.body} caracteres` })
  body?: string

  @ApiPropertyOptional({ enum: CONTENT_VISIBILITIES })
  @IsOptional()
  @IsIn(CONTENT_VISIBILITIES as unknown as string[], { message: 'Escolha: escondido, todos ou jogadores escolhidos' })
  visibility?: ContentVisibility

  /** Ids dos jogadores que veem (com visibility = ESCOLHIDOS). */
  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray({ message: 'Jogadores inválidos' })
  @ArrayMaxSize(100, { message: 'Jogadores demais' })
  @IsInt({ each: true, message: 'Jogadores inválidos' })
  @Min(1, { each: true, message: 'Jogadores inválidos' })
  sharedWith?: number[]
}
