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
import { CREATURE_KINDS, SHEET_LIMITS, type CreatureKind } from '../domain/creature-sheet'

const L = SHEET_LIMITS

/** Número da ficha (Defesa, Movimento, Acerto…): inteiro de 0 a 999, ou `null` (em branco). */
export function Stat(label: string, feminine = false) {
  const invalid = `${label} ${feminine ? 'inválida' : 'inválido'}`
  return function (target: object, key: string) {
    ValidateIf((_, value) => value !== null && value !== undefined)(target, key)
    IsInt({ message: invalid })(target, key)
    Min(L.minStat, { message: invalid })(target, key)
    Max(L.maxStat, { message: `${label} ${feminine ? 'alta' : 'alto'} demais (até ${L.maxStat})` })(target, key)
  }
}

/** Ataque (`hit` = Acerto próprio; `null` = o Valor de Acerto). Vale também para os NPCs. */
export class CreatureAttackDto {
  @IsString({ message: 'Ataque inválido' })
  @MaxLength(L.attackName, { message: `Nome do ataque com até ${L.attackName} caracteres` })
  name: string

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Acerto')
  hit?: number | null

  @IsString({ message: 'Dano inválido' })
  @MaxLength(L.attackDamage, { message: `Dano com até ${L.attackDamage} caracteres` })
  damage: string

  @IsString({ message: 'Efeito inválido' })
  @MaxLength(L.attackEffect, { message: `Efeito do ataque com até ${L.attackEffect} caracteres` })
  effect: string
}

/**
 * Habilidade de Pulso: Acerto (se ataca alguém), efeito, custo em Pulso e o aprimoramento opcional
 * com Pulso de Brasa (custo e efeito). O servidor ajusta os custos ao tipo da ficha.
 */
export class CreatureAbilityDto {
  @IsString({ message: 'Habilidade inválida' })
  @MaxLength(L.abilityName, { message: `Nome da habilidade com até ${L.abilityName} caracteres` })
  name: string

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Acerto')
  hit?: number | null

  @IsString({ message: 'Efeito inválido' })
  @MaxLength(L.abilityEffect, { message: `Efeito da habilidade com até ${L.abilityEffect} caracteres` })
  effect: string

  @IsOptional()
  @IsInt({ message: 'Custo em Pulso inválido' })
  @Min(0, { message: 'Custo em Pulso inválido' })
  @Max(L.abilityCost, { message: `Custo em Pulso até ${L.abilityCost}` })
  cost?: number

  @IsOptional()
  @IsInt({ message: 'Custo em Pulso de Brasa inválido' })
  @Min(0, { message: 'Custo em Pulso de Brasa inválido' })
  @Max(L.abilityCost, { message: `Custo em Pulso de Brasa até ${L.abilityCost}` })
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

  /** Notas do Mestre em Markdown (só o Chefão guarda). Só o dono vê. */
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
  @Stat('Defesa Física', true)
  physicalDefense?: number | null

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Defesa Sobrenatural', true)
  supernaturalDefense?: number | null

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Movimento')
  movement?: number | null

  /** Valor de Acerto: o padrão dos ataques e habilidades que rolam para acertar. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Valor de Acerto')
  hitValue?: number | null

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
  @ArrayMaxSize(L.abilities, { message: `Até ${L.abilities} Habilidades de Pulso` })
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
