import { applyDecorators } from '@nestjs/common'
import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
  type ValidationOptions,
} from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { BOARD_LIMIT } from '../domain/board-rules'
import { SCENE_LIMITS } from '../domain/scene-rules'

const NAME = 'Dê um nome à cena'

/** \`?sceneId=\`: cena onde a ação acontece (padrão: a ativa; outra, só o Mestre). */
export class SceneQuery {
  @ApiPropertyOptional({ description: 'Cena (padrão: a que os jogadores veem)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Cena inválida' })
  @Min(1, { message: 'Cena inválida' })
  sceneId?: number
}

export class CreateSceneDto {
  /** Sem nome: "Cena 2", "Cena 3"… */
  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: NAME })
  @IsNotEmpty({ message: NAME })
  @MaxLength(SCENE_LIMITS.name, { message: `Nome da cena de até ${SCENE_LIMITS.name} caracteres` })
  name?: string
}

export class RenameSceneDto {
  @Trim()
  @IsString({ message: NAME })
  @IsNotEmpty({ message: NAME })
  @MaxLength(SCENE_LIMITS.name, { message: `Nome da cena de até ${SCENE_LIMITS.name} caracteres` })
  name: string
}

export class ActivateSceneDto {
  /** Leva as peças dos personagens (não NPCs) para a cena nova. Padrão: sim. */
  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean({ message: 'Escolha se os personagens vão junto' })
  bringCharacters?: boolean
}

const FogNumber = (limit: number, options: ValidationOptions = {}) =>
  applyDecorators(
    IsNumber({ allowNaN: false, allowInfinity: false }, { ...options, message: 'Área da névoa inválida' }),
    Min(-limit, { ...options, message: 'Área da névoa grande ou longe demais' }),
    Max(limit, { ...options, message: 'Área da névoa grande ou longe demais' }),
  )

/** Retângulo em casas (largura/altura negativas = arrastou para cima/esquerda). */
export class FogRectDto {
  @FogNumber(BOARD_LIMIT)
  x: number

  @FogNumber(BOARD_LIMIT)
  y: number

  @FogNumber(SCENE_LIMITS.fogSide)
  w: number

  @FogNumber(SCENE_LIMITS.fogSide)
  h: number

  /** true = revela; false = cobre de novo. */
  @IsBoolean({ message: 'Escolha revelar ou cobrir' })
  reveal: boolean
}

/** Pincelada redonda: pontos [x0, y0, x1, y1, …] em casas e o raio do pincel. */
export class FogBrushDto {
  @IsArray({ message: 'Pincelada inválida' })
  @ArrayMinSize(2, { message: 'Pincelada inválida' })
  @ArrayMaxSize(SCENE_LIMITS.brushPoints * 2, { message: 'Pincelada longa demais' })
  @FogNumber(BOARD_LIMIT, { each: true })
  points: number[]

  @IsNumber({ allowNaN: false, allowInfinity: false }, { message: 'Tamanho do pincel inválido' })
  @Min(SCENE_LIMITS.brushRadius.min, { message: 'Pincel pequeno demais' })
  @Max(SCENE_LIMITS.brushRadius.max, { message: 'Pincel grande demais' })
  r: number

  @IsBoolean({ message: 'Escolha revelar ou cobrir' })
  reveal: boolean
}

/** (Mestre) Liga/desliga a névoa, revela/cobre um retângulo ou uma pincelada, ou cobre tudo de novo. */
export class UpdateFogDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean({ message: 'Escolha se a névoa fica ligada' })
  enabled?: boolean

  @ApiPropertyOptional({ type: FogRectDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => FogRectDto)
  rect?: FogRectDto

  @ApiPropertyOptional({ type: FogBrushDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => FogBrushDto)
  brush?: FogBrushDto

  /** Cobre a cena inteira de novo (apaga o que foi revelado). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean({ message: 'Opção inválida' })
  reset?: boolean
}
