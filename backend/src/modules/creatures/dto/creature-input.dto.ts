import { ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { CREATURE_LIMITS } from '../domain/creature-rules'
import { ABILITY_KINDS, CREATURE_KINDS, SHEET_LIMITS, type AbilityKind, type CreatureKind } from '../domain/creature-sheet'

const L = SHEET_LIMITS

export class CreatureAttackDto {
  @IsString({ message: 'Ataque inválido' })
  @MaxLength(L.attackName, { message: `Nome do ataque com até ${L.attackName} caracteres` })
  name: string

  @IsString({ message: 'Dano inválido' })
  @MaxLength(L.attackDamage, { message: `Dano com até ${L.attackDamage} caracteres` })
  damage: string

  @IsString({ message: 'Efeito inválido' })
  @MaxLength(L.attackEffect, { message: `Efeito do ataque com até ${L.attackEffect} caracteres` })
  effect: string
}

export class CreatureAbilityDto {
  @IsIn(ABILITY_KINDS as unknown as string[], { message: 'Tipo de habilidade inválido' })
  kind: AbilityKind

  @IsString({ message: 'Habilidade inválida' })
  @MaxLength(L.abilityName, { message: `Nome da habilidade com até ${L.abilityName} caracteres` })
  name: string

  @IsString({ message: 'Efeito inválido' })
  @MaxLength(L.abilityEffect, { message: `Efeito da habilidade com até ${L.abilityEffect} caracteres` })
  effect: string

  @IsOptional()
  @IsInt({ message: 'Custo inválido' })
  @Min(0, { message: 'Custo inválido' })
  @Max(L.abilityCost, { message: 'Custo alto demais' })
  cost?: number

  @IsOptional()
  @IsInt({ message: 'Custo inválido' })
  @Min(0, { message: 'Custo inválido' })
  @Max(L.abilityCost, { message: 'Custo alto demais' })
  upgradeCost?: number

  @IsOptional()
  @IsString({ message: 'Aprimoramento inválido' })
  @MaxLength(L.abilityEffect, { message: `Aprimoramento com até ${L.abilityEffect} caracteres` })
  upgrade?: string
}

export class CreatureEffectDto {
  @IsString({ message: 'Efeito inválido' })
  @MaxLength(L.effectName, { message: `Nome do efeito com até ${L.effectName} caracteres` })
  name: string

  @IsString({ message: 'Efeito inválido' })
  @MaxLength(L.effectText, { message: `Texto do efeito com até ${L.effectText} caracteres` })
  text: string
}

/** Número da ficha (Defesa, Movimento, Centelha, Brasa): inteiro de 0 a 999, ou `null` (em branco). */
function Stat(label: string) {
  return function (target: object, key: string) {
    ValidateIf((_, value) => value !== null && value !== undefined)(target, key)
    IsInt({ message: `${label} inválida` })(target, key)
    Min(L.minStat, { message: `${label} inválida` })(target, key)
    Max(L.maxStat, { message: `${label} alta demais` })(target, key)
  }
}

export class CreateCreatureDto {
  /** Mundo da criatura (um mundo seu); `null` tira do mundo. Na edição, sem ele continua o mesmo. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt({ message: 'Escolha um mundo' })
  @Min(1, { message: 'Escolha um mundo' })
  worldId?: number | null

  @Trim()
  @IsString({ message: 'Dê um nome à criatura' })
  @IsNotEmpty({ message: 'Dê um nome à criatura' })
  @MaxLength(CREATURE_LIMITS.name, { message: `O nome deve ter no máximo ${CREATURE_LIMITS.name} caracteres` })
  name: string

  @ApiPropertyOptional({ enum: CREATURE_KINDS, default: 'MONSTRO' })
  @IsOptional()
  @IsIn(CREATURE_KINDS as unknown as string[], { message: 'Escolha: Monstro comum, Mini-chefe ou Chefão' })
  kind?: CreatureKind

  /** Vitalidade. */
  @ApiPropertyOptional({ minimum: CREATURE_LIMITS.minHp, maximum: CREATURE_LIMITS.maxHp })
  @IsOptional()
  @IsInt({ message: 'Vitalidade inválida' })
  @Min(CREATURE_LIMITS.minHp, { message: 'A Vitalidade precisa ser pelo menos 1' })
  @Max(CREATURE_LIMITS.maxHp, { message: 'Vitalidade alta demais' })
  maxHp?: number

  /** DES: o teste de iniciativa na mesa (padrão 10). */
  @ApiPropertyOptional({ minimum: 0, maximum: CREATURE_LIMITS.dexterity })
  @IsOptional()
  @IsInt({ message: 'DES inválida' })
  @Min(0, { message: 'DES inválida' })
  @Max(CREATURE_LIMITS.dexterity, { message: 'DES alta demais' })
  dexterity?: number

  /** Notas do Mestre em Markdown. Só o dono vê. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Notas inválidas' })
  @MaxLength(CREATURE_LIMITS.notes, { message: `As notas devem ter no máximo ${CREATURE_LIMITS.notes} caracteres` })
  notes?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Descrição inválida' })
  @MaxLength(L.description, { message: `A descrição deve ter no máximo ${L.description} caracteres` })
  description?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Papel na história inválido' })
  @MaxLength(L.storyRole, { message: `O papel na história deve ter no máximo ${L.storyRole} caracteres` })
  storyRole?: string

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Defesa')
  defense?: number | null

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Movimento')
  movement?: number | null

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Pulsos inválidos' })
  @Min(0, { message: 'Pulsos inválidos' })
  @Max(10, { message: 'Pulsos demais' })
  pulses?: number

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Pulsos de Brasa inválidos' })
  @Min(0, { message: 'Pulsos de Brasa inválidos' })
  @Max(10, { message: 'Pulsos de Brasa demais' })
  emberPulses?: number

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Centelha')
  spark?: number | null

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Brasa')
  embers?: number | null

  @ApiPropertyOptional({ type: [CreatureAttackDto] })
  @IsOptional()
  @IsArray({ message: 'Ataques inválidos' })
  @ArrayMaxSize(L.attacks, { message: `Até ${L.attacks} ataques` })
  @ValidateNested({ each: true })
  @Type(() => CreatureAttackDto)
  attacks?: CreatureAttackDto[]

  @ApiPropertyOptional({ type: [CreatureAbilityDto] })
  @IsOptional()
  @IsArray({ message: 'Habilidades inválidas' })
  @ArrayMaxSize(20, { message: 'Habilidades demais' })
  @ValidateNested({ each: true })
  @Type(() => CreatureAbilityDto)
  abilities?: CreatureAbilityDto[]

  @ApiPropertyOptional({ type: [CreatureEffectDto] })
  @IsOptional()
  @IsArray({ message: 'Efeitos inválidos' })
  @ArrayMaxSize(L.effects, { message: `Até ${L.effects} efeitos especiais` })
  @ValidateNested({ each: true })
  @Type(() => CreatureEffectDto)
  effects?: CreatureEffectDto[]
}

export class UpdateCreatureDto extends PartialType(CreateCreatureDto) {}
