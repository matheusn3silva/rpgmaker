import { applyDecorators } from '@nestjs/common'
import { ApiPropertyOptional } from '@nestjs/swagger'
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { BOARD_LIMIT } from '../domain/board-rules'
import { COLOR_PATTERN, DRAWING_LIMITS, DRAWING_SHAPES, type DrawingShape } from '../domain/drawing-rules'

export class CreateTableDto {
  @Trim()
  @IsString({ message: 'Informe o nome da mesa' })
  @IsNotEmpty({ message: 'Informe o nome da mesa' })
  @MaxLength(80, { message: 'O nome da mesa deve ter no máximo 80 caracteres' })
  name: string

  /** Sistema de RPG (o oficial, um público ou um seu). Sem ele, a mesa usa o oficial. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Escolha um sistema de RPG' })
  @Min(1, { message: 'Escolha um sistema de RPG' })
  systemId?: number
}

/** Edição (Mestre): só os campos enviados mudam. */
export class UpdateTableDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Informe o nome da mesa' })
  @IsNotEmpty({ message: 'Informe o nome da mesa' })
  @MaxLength(80, { message: 'O nome da mesa deve ter no máximo 80 caracteres' })
  name?: string

  /** Sistema de RPG (o oficial, um público ou um seu). Sem ele, a mesa usa o oficial. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Escolha um sistema de RPG' })
  @Min(1, { message: 'Escolha um sistema de RPG' })
  systemId?: number
}

export class JoinTableDto {
  @IsString({ message: 'Informe o código do convite' })
  @IsNotEmpty({ message: 'Informe o código do convite' })
  @MaxLength(32, { message: 'Convite inválido' })
  code: string
}

/** Coordenada de casa (grade infinita, com um limite de segurança). */
const Coordinate = () =>
  applyDecorators(
    IsInt({ message: 'Posição inválida' }),
    Min(-BOARD_LIMIT, { message: 'Essa casa está longe demais' }),
    Max(BOARD_LIMIT, { message: 'Essa casa está longe demais' }),
  )

/**
 * Coloca uma peça perto da casa (x, y): um personagem SEU (`characterId`) ou,
 * só o Mestre, uma criatura (`name` + `maxHp`).
 */
export class PlaceTokenDto {
  @ApiPropertyOptional()
  @ValidateIf((dto: PlaceTokenDto) => dto.name === undefined)
  @IsInt({ message: 'Escolha um personagem ou dê um nome à criatura' })
  @Min(1, { message: 'Personagem inválido' })
  characterId?: number

  @ApiPropertyOptional()
  @ValidateIf((dto: PlaceTokenDto) => dto.characterId === undefined)
  @Trim()
  @IsString({ message: 'Dê um nome à criatura' })
  @IsNotEmpty({ message: 'Dê um nome à criatura' })
  @MaxLength(50, { message: 'O nome da criatura deve ter no máximo 50 caracteres' })
  name?: string

  @ApiPropertyOptional({ minimum: 1, maximum: 9999 })
  @IsOptional()
  @IsInt({ message: 'Vida inválida' })
  @Min(1, { message: 'A Vida precisa ser pelo menos 1' })
  @Max(9999, { message: 'Vida alta demais' })
  maxHp?: number

  @Coordinate()
  x: number

  @Coordinate()
  y: number
}

/** Muda a posição e/ou a Vida/Centelha atuais da peça (só o que for enviado). */
export class UpdateTokenDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Coordinate()
  x?: number

  @ApiPropertyOptional()
  @IsOptional()
  @Coordinate()
  y?: number

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Vida inválida' })
  @Min(0, { message: 'A Vida não pode ser negativa' })
  @Max(9999, { message: 'Vida alta demais' })
  hp?: number

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Centelha inválida' })
  @Min(0, { message: 'A Centelha não pode ser negativa' })
  @Max(9999, { message: 'Centelha alta demais' })
  spark?: number
}

export class CreateDrawingDto {
  @IsIn(DRAWING_SHAPES, { message: 'Forma de desenho inválida' })
  shape: DrawingShape

  @Matches(COLOR_PATTERN, { message: 'Cor inválida' })
  color: string

  @IsNumber({}, { message: 'Espessura inválida' })
  @Min(DRAWING_LIMITS.minWidth, { message: 'Traço fino demais' })
  @Max(DRAWING_LIMITS.maxWidth, { message: 'Traço grosso demais' })
  width: number

  @IsArray({ message: 'Desenho inválido' })
  @ArrayMaxSize(DRAWING_LIMITS.maxPoints * 2, { message: 'Desenho muito longo: faça em partes' })
  @IsNumber({}, { each: true, message: 'Desenho inválido' })
  points: number[]
}
