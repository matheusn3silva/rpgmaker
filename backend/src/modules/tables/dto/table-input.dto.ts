import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { GRID_LIMITS } from '../domain/board-rules'

export class CreateTableDto {
  @Trim()
  @IsString({ message: 'Informe o nome da mesa' })
  @IsNotEmpty({ message: 'Informe o nome da mesa' })
  @MaxLength(80, { message: 'O nome da mesa deve ter no máximo 80 caracteres' })
  name: string

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Descrição inválida' })
  @MaxLength(500, { message: 'A descrição deve ter no máximo 500 caracteres' })
  description?: string
}

/** Edição: mesmos campos + tamanho da grade (opcional). Descrição vazia apaga. */
export class UpdateTableDto extends CreateTableDto {
  @ApiPropertyOptional({ minimum: GRID_LIMITS.min, maximum: GRID_LIMITS.max })
  @IsOptional()
  @IsInt({ message: 'Número de colunas inválido' })
  @Min(GRID_LIMITS.min, { message: `A grade precisa de pelo menos ${GRID_LIMITS.min} colunas` })
  @Max(GRID_LIMITS.max, { message: `A grade pode ter no máximo ${GRID_LIMITS.max} colunas` })
  gridCols?: number

  @ApiPropertyOptional({ minimum: GRID_LIMITS.min, maximum: GRID_LIMITS.max })
  @IsOptional()
  @IsInt({ message: 'Número de linhas inválido' })
  @Min(GRID_LIMITS.min, { message: `A grade precisa de pelo menos ${GRID_LIMITS.min} linhas` })
  @Max(GRID_LIMITS.max, { message: `A grade pode ter no máximo ${GRID_LIMITS.max} linhas` })
  gridRows?: number
}

export class JoinTableDto {
  @IsString({ message: 'Informe o código do convite' })
  @IsNotEmpty({ message: 'Informe o código do convite' })
  @MaxLength(32, { message: 'Convite inválido' })
  code: string
}

export class SelectCharacterDto {
  /** `null` = não levar personagem (ex.: o Mestre). */
  @ValidateIf((_, value) => value !== null)
  @IsInt({ message: 'Personagem inválido' })
  @Min(1, { message: 'Personagem inválido' })
  characterId: number | null
}

/** Nova posição de uma peça, em casas da grade (0 = canto superior esquerdo). */
export class MoveTokenDto {
  @IsInt({ message: 'Posição inválida' })
  @Min(0, { message: 'Essa casa está fora do tabuleiro' })
  x: number

  @IsInt({ message: 'Posição inválida' })
  @Min(0, { message: 'Essa casa está fora do tabuleiro' })
  y: number
}
