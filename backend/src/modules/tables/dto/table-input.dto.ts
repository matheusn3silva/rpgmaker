import { applyDecorators } from '@nestjs/common'
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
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
  ValidateNested,
} from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { BACKGROUND_LIMITS } from '../domain/background-rules'
import { BOARD_LIMIT, TOKEN_SIZE, TOKEN_VISION } from '../domain/board-rules'
import { COLOR_PATTERN, DRAWING_LIMITS, DRAWING_SHAPES, type DrawingShape } from '../domain/drawing-rules'
import { GROUP_MOVE_LIMIT } from '../domain/group-move'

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

  /** Mundo da mesa (um mundo seu). Sem ele, a mesa fica sem mundo. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Escolha um mundo' })
  @Min(1, { message: 'Escolha um mundo' })
  worldId?: number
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

  /** Mundo da mesa (um mundo seu); `null` tira a mesa do mundo. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt({ message: 'Escolha um mundo' })
  @Min(1, { message: 'Escolha um mundo' })
  worldId?: number | null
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
 * só o Mestre, uma criatura avulsa (`name` + `maxHp`), do bestiário
 * (`creatureId`; `name` e `maxHp` opcionais trocam os da criatura) ou um NPC seu
 * (`npcId`; `name` opcional troca o do NPC).
 */
export class PlaceTokenDto {
  @ApiPropertyOptional()
  @ValidateIf((dto: PlaceTokenDto) => dto.name === undefined && dto.creatureId === undefined && dto.npcId === undefined)
  @IsInt({ message: 'Escolha um personagem ou dê um nome à criatura' })
  @Min(1, { message: 'Personagem inválido' })
  characterId?: number

  /** Criatura do SEU bestiário (só o Mestre). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Criatura inválida' })
  @Min(1, { message: 'Criatura inválida' })
  creatureId?: number

  /** NPC SEU (só o Mestre). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'NPC inválido' })
  @Min(1, { message: 'NPC inválido' })
  npcId?: number

  @ApiPropertyOptional()
  @ValidateIf((dto: PlaceTokenDto) => dto.name !== undefined || (dto.characterId === undefined && dto.creatureId === undefined && dto.npcId === undefined))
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

  /** Cena onde colocar (padrão: a ativa; outra, só o Mestre, que está preparando). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Cena inválida' })
  @Min(1, { message: 'Cena inválida' })
  sceneId?: number

  /** Tamanho da peça (lado em casas, 1 a 5). Padrão: 2 (`TOKEN_SIZE.initial`). */
  @ApiPropertyOptional({ minimum: TOKEN_SIZE.min, maximum: TOKEN_SIZE.max })
  @IsOptional()
  @IsInt({ message: 'Tamanho inválido' })
  @Min(TOKEN_SIZE.min, { message: `O tamanho vai de ${TOKEN_SIZE.min} a ${TOKEN_SIZE.max} casas` })
  @Max(TOKEN_SIZE.max, { message: `O tamanho vai de ${TOKEN_SIZE.min} a ${TOKEN_SIZE.max} casas` })
  size?: number
}

/** Uma peça do movimento em grupo: o id e a casa nova (canto de cima, à esquerda). */
export class TokenMoveDto {
  @ApiProperty()
  @IsInt({ message: 'Peça inválida' })
  @Min(1, { message: 'Peça inválida' })
  id: number

  @ApiProperty()
  @Coordinate()
  x: number

  @ApiProperty()
  @Coordinate()
  y: number
}

/** Várias peças movidas juntas (seleção múltipla). Todas da mesma cena. */
export class MoveTokensDto {
  @ApiProperty({ type: [TokenMoveDto] })
  @IsArray({ message: 'Informe as peças' })
  @ArrayMinSize(1, { message: 'Informe as peças' })
  @ArrayMaxSize(GROUP_MOVE_LIMIT, { message: `Mova até ${GROUP_MOVE_LIMIT} peças de uma vez` })
  @ValidateNested({ each: true })
  @Type(() => TokenMoveDto)
  moves: TokenMoveDto[]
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

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Brasa inválida' })
  @Min(0, { message: 'A Brasa não pode ser negativa' })
  @Max(9999, { message: 'Brasa alta demais' })
  embers?: number

  /** Usos de Pulso (e de Pulso de Brasa) já gastos neste combate (criaturas do bestiário). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Pulsos inválidos' })
  @Min(0, { message: 'Pulsos inválidos' })
  @Max(10, { message: 'Pulsos inválidos' })
  pulsesUsed?: number

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Pulsos de Brasa inválidos' })
  @Min(0, { message: 'Pulsos de Brasa inválidos' })
  @Max(10, { message: 'Pulsos de Brasa inválidos' })
  emberPulsesUsed?: number

  /** Tamanho da peça: lado em casas (1 a 5). */
  @ApiPropertyOptional({ minimum: TOKEN_SIZE.min, maximum: TOKEN_SIZE.max })
  @IsOptional()
  @IsInt({ message: 'Tamanho inválido' })
  @Min(TOKEN_SIZE.min, { message: `O tamanho vai de ${TOKEN_SIZE.min} a ${TOKEN_SIZE.max} casas` })
  @Max(TOKEN_SIZE.max, { message: `O tamanho vai de ${TOKEN_SIZE.min} a ${TOKEN_SIZE.max} casas` })
  size?: number

  /** (Mestre) Raio de visão na névoa, em casas (`null` = sem visão própria). */
  @ApiPropertyOptional({ minimum: TOKEN_VISION.min, maximum: TOKEN_VISION.max, nullable: true })
  @IsOptional()
  @IsInt({ message: 'Visão inválida' })
  @Min(TOKEN_VISION.min, { message: `A visão vai de ${TOKEN_VISION.min} a ${TOKEN_VISION.max} casas` })
  @Max(TOKEN_VISION.max, { message: `A visão vai de ${TOKEN_VISION.min} a ${TOKEN_VISION.max} casas` })
  vision?: number | null

  /** Escudo: pontos que absorvem o dano antes da Vida (0 = sem escudo). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Escudo inválido' })
  @Min(0, { message: 'O escudo não pode ser negativo' })
  @Max(9999, { message: 'Escudo alto demais' })
  shield?: number
}

/** Posição do mapa, em casas (pode ser fracionada). */
const MapCoordinate = () =>
  applyDecorators(
    IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Posição inválida' }),
    Min(-BACKGROUND_LIMITS.position, { message: 'O mapa está longe demais' }),
    Max(BACKGROUND_LIMITS.position, { message: 'O mapa está longe demais' }),
  )

/** (Mestre) Ajusta o mapa de fundo e/ou mostra/esconde a grade (só o que for enviado). */
export class UpdateBackgroundDto {
  @ApiPropertyOptional()
  @IsOptional()
  @MapCoordinate()
  x?: number

  @ApiPropertyOptional()
  @IsOptional()
  @MapCoordinate()
  y?: number

  /** Largura em casas; a altura segue a proporção da imagem. */
  @ApiPropertyOptional({ minimum: BACKGROUND_LIMITS.minWidth, maximum: BACKGROUND_LIMITS.maxWidth })
  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Tamanho inválido' })
  @Min(BACKGROUND_LIMITS.minWidth, { message: `O mapa precisa ter pelo menos ${BACKGROUND_LIMITS.minWidth} casa de largura` })
  @Max(BACKGROUND_LIMITS.maxWidth, { message: `O mapa pode ter no máximo ${BACKGROUND_LIMITS.maxWidth} casas de largura` })
  width?: number

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean({ message: 'Escolha se a grade aparece' })
  showGrid?: boolean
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

  /** Cena (padrão: a ativa; outra, só o Mestre). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Cena inválida' })
  @Min(1, { message: 'Cena inválida' })
  sceneId?: number
}
