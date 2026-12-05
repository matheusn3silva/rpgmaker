import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { JOURNAL_LIMITS } from '../domain/journal-rules'

const TITLE = 'Dê um título à entrada'
const BODY = 'Escreva o que aconteceu'

export class CreateJournalEntryDto {
  @Trim()
  @IsString({ message: TITLE })
  @IsNotEmpty({ message: TITLE })
  @MaxLength(JOURNAL_LIMITS.title, { message: `Título de até ${JOURNAL_LIMITS.title} caracteres` })
  title: string

  /** Texto em Markdown. */
  @Trim()
  @IsString({ message: BODY })
  @IsNotEmpty({ message: BODY })
  @MaxLength(JOURNAL_LIMITS.body, { message: `Texto de até ${JOURNAL_LIMITS.body} caracteres` })
  body: string
}

export class UpdateJournalEntryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: TITLE })
  @IsNotEmpty({ message: TITLE })
  @MaxLength(JOURNAL_LIMITS.title, { message: `Título de até ${JOURNAL_LIMITS.title} caracteres` })
  title?: string

  @ApiPropertyOptional({ description: 'Texto em Markdown' })
  @IsOptional()
  @Trim()
  @IsString({ message: BODY })
  @IsNotEmpty({ message: BODY })
  @MaxLength(JOURNAL_LIMITS.body, { message: `Texto de até ${JOURNAL_LIMITS.body} caracteres` })
  body?: string
}

export class ListJournalQuery {
  @ApiPropertyOptional({ description: 'Entradas com id menor que este (página anterior)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Página inválida' })
  @Min(1, { message: 'Página inválida' })
  before?: number
}
