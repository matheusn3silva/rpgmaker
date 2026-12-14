import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { SKILL_TYPES, type SkillTypeKey } from '../../characters/domain/skill-types'
import { SPARK_ATTRIBUTES, type SparkAttribute } from '../../characters/domain/spark-calculator'
import { SKILL_RESOURCE_COST_MAX } from '../../systems/domain/skill-resource'
import { SkillTargetingDto } from '../../tables/dto/skill-targeting.dto'
import { CLASS_LIMITS } from '../domain/class-rules'

const SKILL_REQUIRED = 'Cada habilidade precisa de nome e descrição'
const COST_MESSAGE = `Custos de 0 a ${CLASS_LIMITS.cost}`
const RESOURCE_COST_MESSAGE = `O custo do Recurso deve ficar entre 0 e ${SKILL_RESOURCE_COST_MAX}`

/** Habilidade da classe. Centelha, Brasa e aprimoramento só no RPG Maker; nos outros sistemas, um Recurso da ficha. */
export class ClassSkillDto {
  @Trim()
  @IsString({ message: SKILL_REQUIRED })
  @IsNotEmpty({ message: SKILL_REQUIRED })
  @MaxLength(CLASS_LIMITS.skillName, { message: `O nome da habilidade deve ter no máximo ${CLASS_LIMITS.skillName} caracteres` })
  name: string

  /** Ativa (ação, movimento, reação ou ação bônus) ou Passiva. Sem ele: Ativa (ação). */
  @ApiPropertyOptional({ enum: SKILL_TYPES })
  @IsOptional()
  @IsIn(SKILL_TYPES as unknown as string[], { message: 'Tipo de habilidade inválido' })
  type?: SkillTypeKey

  @Trim()
  @IsString({ message: SKILL_REQUIRED })
  @IsNotEmpty({ message: SKILL_REQUIRED })
  @MaxLength(CLASS_LIMITS.skillDescription, { message: `A descrição da habilidade deve ter no máximo ${CLASS_LIMITS.skillDescription} caracteres` })
  description: string

  /** Custo em Centelha (RPG Maker). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: COST_MESSAGE })
  @Min(0, { message: COST_MESSAGE })
  @Max(CLASS_LIMITS.cost, { message: COST_MESSAGE })
  sparkCost?: number

  /** Efeito ao aprimorar com Brasa (RPG Maker). */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Trim()
  @IsString({ message: 'Aprimoramento inválido' })
  @MaxLength(CLASS_LIMITS.skillDescription, { message: `O aprimoramento deve ter no máximo ${CLASS_LIMITS.skillDescription} caracteres` })
  upgradeDescription?: string | null

  /** Custo em Brasa do aprimoramento (RPG Maker). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: COST_MESSAGE })
  @Min(0, { message: COST_MESSAGE })
  @Max(CLASS_LIMITS.cost, { message: COST_MESSAGE })
  emberCost?: number

  /** Fora do RPG Maker: o Recurso da ficha do sistema que a habilidade gasta (id do campo; vazio = nenhum). */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString({ message: 'Recurso inválido' })
  @MaxLength(40, { message: 'Recurso inválido' })
  resourceField?: string | null

  /** Quanto do Recurso a habilidade gasta na mesa (0 a 99). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: RESOURCE_COST_MESSAGE })
  @Min(0, { message: RESOURCE_COST_MESSAGE })
  @Max(SKILL_RESOURCE_COST_MAX, { message: RESOURCE_COST_MESSAGE })
  resourceCost?: number

  /** Alvos e efeito na mesa (`null` = sem alvos: só a rolagem no chat). */
  @ApiPropertyOptional({ type: SkillTargetingDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => SkillTargetingDto)
  targeting?: SkillTargetingDto | null
}

export class CreateClassDto {
  /** Sistema da classe (sem ele: o RPG Maker). Não muda depois de criada. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Escolha um sistema de RPG' })
  @Min(1, { message: 'Escolha um sistema de RPG' })
  systemId?: number

  @Trim()
  @IsString({ message: 'Dê um nome à classe' })
  @IsNotEmpty({ message: 'Dê um nome à classe' })
  @MaxLength(CLASS_LIMITS.name, { message: `O nome deve ter no máximo ${CLASS_LIMITS.name} caracteres` })
  name: string

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Descrição inválida' })
  @MaxLength(CLASS_LIMITS.description, { message: `A descrição deve ter no máximo ${CLASS_LIMITS.description} caracteres` })
  description?: string

  /** RPG Maker: atributo que entra na Centelha com o POD (CON, DES ou INT). Ignorado nos outros sistemas. */
  @ApiPropertyOptional({ enum: SPARK_ATTRIBUTES })
  @IsOptional()
  @IsIn(SPARK_ATTRIBUTES as unknown as string[], { message: 'Escolha CON, DES ou INT para a Centelha' })
  sparkAttribute?: SparkAttribute

  /** Pública: todos veem, usam e copiam. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean({ message: 'Visibilidade inválida' })
  isPublic?: boolean

  /** Habilidades da classe (na edição, a lista enviada substitui a anterior). */
  @ApiPropertyOptional({ type: [ClassSkillDto] })
  @IsOptional()
  @IsArray({ message: 'Habilidades inválidas' })
  @ArrayMaxSize(CLASS_LIMITS.skills, { message: `Use no máximo ${CLASS_LIMITS.skills} habilidades por classe` })
  @ValidateNested({ each: true })
  @Type(() => ClassSkillDto)
  skills?: ClassSkillDto[]
}

/** Edição: só os campos enviados mudam. O sistema não muda (as fichas dependem dele). */
export class UpdateClassDto extends PartialType(OmitType(CreateClassDto, ['systemId'] as const)) {}

export class ListClassesQuery {
  /** Só as classes deste sistema. */
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Sistema inválido' })
  @Min(1, { message: 'Sistema inválido' })
  systemId?: number
}
