import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { EFFECT_KINDS, EFFECT_LIMITS, EFFECT_TESTS, type EffectKind, type EffectTest } from '../domain/token-effects'

export const HIT_KINDS = ['DANO', 'CURA'] as const
export type HitKind = (typeof HIT_KINDS)[number]

/** Dano (o escudo absorve primeiro) ou cura (até a Vida máxima). */
export class HitTokenDto {
  @ApiProperty({ enum: HIT_KINDS })
  @IsIn(HIT_KINDS as unknown as string[], { message: 'Escolha dano ou cura' })
  kind: HitKind

  @IsInt({ message: 'Informe um número inteiro' })
  @Min(1, { message: 'Informe um número maior que zero' })
  @Max(EFFECT_LIMITS.amount, { message: 'Número alto demais' })
  amount: number
}

/** Efeito novo na peça (buff ou debuff). */
export class AddEffectDto {
  @Trim()
  @IsString({ message: 'Dê um nome ao efeito' })
  @IsNotEmpty({ message: 'Dê um nome ao efeito' })
  @MaxLength(EFFECT_LIMITS.name, { message: `O nome do efeito pode ter até ${EFFECT_LIMITS.name} caracteres` })
  name: string

  @ApiProperty({ enum: EFFECT_KINDS })
  @IsIn(EFFECT_KINDS as unknown as string[], { message: 'Escolha se o efeito é bom ou ruim' })
  kind: EffectKind

  /** Soma na Vida máxima (pode ser negativo). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Modificador de Vida inválido' })
  @Min(-EFFECT_LIMITS.modifier, { message: 'Modificador de Vida alto demais' })
  @Max(EFFECT_LIMITS.modifier, { message: 'Modificador de Vida alto demais' })
  maxHp?: number

  /** Soma na Centelha máxima (pode ser negativo). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Modificador de Centelha inválido' })
  @Min(-EFFECT_LIMITS.modifier, { message: 'Modificador de Centelha alto demais' })
  @Max(EFFECT_LIMITS.modifier, { message: 'Modificador de Centelha alto demais' })
  maxSpark?: number

  /** Vantagem ou desvantagem nos testes da peça (`null` = nenhum). */
  @ApiPropertyOptional({ enum: EFFECT_TESTS, nullable: true })
  @ValidateIf((dto: AddEffectDto) => dto.test !== undefined && dto.test !== null)
  @IsIn(EFFECT_TESTS as unknown as string[], { message: 'Escolha: vantagem ou desvantagem' })
  test?: EffectTest | null
}

/** (Mestre) Morreu (`true`) ou voltou à vida (`false`). */
export class TokenDeathDto {
  @IsBoolean({ message: 'Informe se a peça morreu' })
  dead: boolean
}
