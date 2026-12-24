import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { ArrayMaxSize, ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator'
import { COMBAT_LIMITS } from '../domain/initiative'
import { DAMAGE_TYPES, type DamageType } from '../domain/damage-defense'
import { Trim } from '../../../common/transformers/trim'
import { EFFECT_ICONS, EFFECT_KINDS, EFFECT_LIMITS, EFFECT_TESTS, type EffectIcon, type EffectKind, type EffectTest } from '../domain/token-effects'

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

  /** No dano: qual Defesa da peça desconta (`FISICO`, o padrão; `SOBRENATURAL`; `IGNORA` = nenhuma). */
  @ApiPropertyOptional({ enum: DAMAGE_TYPES })
  @IsOptional()
  @IsIn(DAMAGE_TYPES as unknown as string[], { message: 'O dano é físico, sobrenatural ou ignora a Defesa' })
  damageType?: DamageType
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

  /** Ícone do efeito (`null` = a inicial do nome). */
  @ApiPropertyOptional({ enum: EFFECT_ICONS, nullable: true })
  @ValidateIf((dto: AddEffectDto) => dto.icon !== undefined && dto.icon !== null)
  @IsIn(EFFECT_ICONS as unknown as string[], { message: 'Ícone de efeito inválido' })
  icon?: EffectIcon | null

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

  /** No início de cada turno do alvo: negativo = dano, positivo = cura. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Dano/cura por turno inválido' })
  @Min(-EFFECT_LIMITS.perTurn, { message: 'Dano por turno alto demais' })
  @Max(EFFECT_LIMITS.perTurn, { message: 'Cura por turno alta demais' })
  perTurn?: number

  /** Duração em turnos do alvo (`null` = até alguém tirar). */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsInt({ message: 'Duração inválida' })
  @Min(1, { message: 'A duração é de pelo menos 1 turno' })
  @Max(EFFECT_LIMITS.turns, { message: `A duração pode ser de até ${EFFECT_LIMITS.turns} turnos` })
  turns?: number | null

  /** Na batalha, a peça perde a vez enquanto o efeito durar. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean({ message: 'Informe se a peça perde a vez' })
  skipTurn?: boolean
}

/** (Mestre) Morreu (`true`) ou voltou à vida (`false`). */
export class TokenDeathDto {
  @IsBoolean({ message: 'Informe se a peça morreu' })
  dead: boolean
}

/** (Mestre) Começa a batalha na cena (`?sceneId=`). Sem `tokenIds`: todas as peças vivas da cena. */
export class StartBattleDto {
  @ApiPropertyOptional({ type: [Number] })
  @IsOptional()
  @IsArray({ message: 'Escolha as peças da batalha' })
  @ArrayMaxSize(COMBAT_LIMITS.entries, { message: `A batalha pode ter até ${COMBAT_LIMITS.entries} peças` })
  @IsInt({ each: true, message: 'Peça inválida' })
  tokenIds?: number[]
}

/** Finalizar a ação: de quem é a vez que termina (evita pular alguém com dois cliques). */
export class EndTurnDto {
  @IsInt({ message: 'Peça inválida' })
  tokenId: number
}

/** (Mestre) Passar a rodada: a rodada que termina (evita pular duas com dois cliques). */
export class NextRoundDto {
  @IsInt({ message: 'Rodada inválida' })
  @Min(1, { message: 'Rodada inválida' })
  round: number
}

/** (Mestre) Põe uma peça na batalha (ela rola a iniciativa para entrar na fila). */
export class AddCombatantDto {
  @IsInt({ message: 'Peça inválida' })
  tokenId: number
}

/** Rolar a iniciativa destas peças (as que quem pede controla). */
export class RollInitiativeDto {
  @ApiProperty({ type: [Number] })
  @IsArray({ message: 'Escolha as peças' })
  @ArrayNotEmpty({ message: 'Escolha as peças' })
  @ArrayMaxSize(COMBAT_LIMITS.entries, { message: `A batalha pode ter até ${COMBAT_LIMITS.entries} peças` })
  @IsInt({ each: true, message: 'Peça inválida' })
  tokenIds: number[]
}

/** (Mestre) Muda a posição de uma peça na fila (a ordem sai da iniciativa; o Mestre ajusta). */
export class UpdateCombatantDto {
  /** Nova posição na fila (0 = primeiro). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Posição inválida' })
  @Min(0, { message: 'Posição inválida' })
  position?: number
}
