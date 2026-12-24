import { ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { CreatureAbilityDto, CreatureAttackDto, Stat } from '../../creatures/dto/creature-input.dto'
import { NPC_CATEGORIES, NPC_ENTITY_LIMITS as E, type NpcCategory } from '../domain/npc-rules'
import {
  NPC_EMBER_PULSES_MAX,
  NPC_IMPORTANCES,
  NPC_LIMITS as L,
  NPC_PULSES,
  NPC_RELATIONS,
  type NpcImportance,
  type NpcRelation,
} from '../domain/npc-sheet'

const short = (field: string) => ({ message: `${field} com até ${L.shortText} caracteres` })
const long = (field: string) => ({ message: `${field} com até ${L.longText} caracteres` })

export class NpcConnectionDto {
  @IsString({ message: 'Conexão inválida' })
  @MaxLength(L.linkName, { message: `Nome da conexão com até ${L.linkName} caracteres` })
  name: string

  @IsString({ message: 'Conexão inválida' })
  @MaxLength(L.linkText, { message: `Natureza da conexão com até ${L.linkText} caracteres` })
  nature: string
}

export class NpcHookDto {
  @IsString({ message: 'Gancho inválido' })
  @MaxLength(L.linkName, { message: `Personagem do gancho com até ${L.linkName} caracteres` })
  character: string

  @IsString({ message: 'Gancho inválido' })
  @MaxLength(L.linkText, { message: `Gancho com até ${L.linkText} caracteres` })
  hook: string
}

/** Ficha de NPC (Secundário ou Importante). Tudo opcional: o servidor completa e normaliza. */
export class NpcSheetDto {
  @IsOptional()
  @IsIn(NPC_IMPORTANCES as unknown as string[], { message: 'Tipo de NPC inválido' })
  importance?: NpcImportance

  @IsOptional() @IsString() @MaxLength(L.shortText, short('Localização'))
  location?: string

  @IsOptional() @IsString() @MaxLength(L.longText, long('Aparência'))
  appearance?: string

  @IsOptional() @IsString() @MaxLength(L.longText, long('Motivação'))
  motivation?: string

  @IsOptional()
  @IsArray({ message: 'Segredos inválidos' })
  @ArrayMaxSize(L.secrets, { message: `Até ${L.secrets} segredos` })
  @IsString({ each: true, message: 'Segredo inválido' })
  @MaxLength(L.secret, { each: true, message: `Cada segredo com até ${L.secret} caracteres` })
  secrets?: string[]

  @IsOptional()
  @IsIn(NPC_RELATIONS as unknown as string[], { message: 'Relação inválida' })
  relation?: NpcRelation

  @IsOptional() @IsString() @MaxLength(L.longText, long('Papel na história'))
  storyRole?: string

  @IsOptional() @IsString() @MaxLength(L.longText, long('Histórico'))
  background?: string

  @IsOptional()
  @IsArray({ message: 'Conexões inválidas' })
  @ArrayMaxSize(L.connections, { message: `Até ${L.connections} conexões` })
  @ValidateNested({ each: true })
  @Type(() => NpcConnectionDto)
  connections?: NpcConnectionDto[]

  @IsOptional()
  @IsArray({ message: 'Ganchos inválidos' })
  @ArrayMaxSize(L.hooks, { message: `Até ${L.hooks} ganchos` })
  @ValidateNested({ each: true })
  @Type(() => NpcHookDto)
  hooks?: NpcHookDto[]

  @IsOptional() @IsString() @MaxLength(L.longText, long('Arco'))
  arc?: string

  @IsOptional() @IsString() @MaxLength(L.notes, { message: `Notas do Mestre com até ${L.notes} caracteres` })
  notes?: string

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Defesa Física', true)
  physicalDefense?: number | null

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Defesa Sobrenatural', true)
  supernaturalDefense?: number | null

  /** Valor de Acerto: o padrão dos ataques e habilidades que rolam para acertar. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @Stat('Valor de Acerto')
  hitValue?: number | null

  @IsOptional()
  @IsArray({ message: 'Ataques inválidos' })
  @ArrayMaxSize(L.attacks, { message: `Até ${L.attacks} ataques` })
  @ValidateNested({ each: true })
  @Type(() => CreatureAttackDto)
  attacks?: CreatureAttackDto[]

  /** Só no Importante: Pulso por combate (0 = não tem, 2 ou 3). */
  @ApiPropertyOptional({ enum: NPC_PULSES })
  @IsOptional()
  @IsIn(NPC_PULSES as unknown as number[], { message: 'Pulso: não tem, 2 ou 3 usos por combate' })
  pulses?: number

  /** Só no Importante, com Pulso: Pulso de Brasa por combate (0 a 2). */
  @ApiPropertyOptional({ minimum: 0, maximum: NPC_EMBER_PULSES_MAX })
  @IsOptional()
  @IsInt({ message: 'Pulso de Brasa inválido' })
  @Min(0, { message: 'Pulso de Brasa inválido' })
  @Max(NPC_EMBER_PULSES_MAX, { message: `Pulso de Brasa até ${NPC_EMBER_PULSES_MAX} usos` })
  emberPulses?: number

  /** Só no Importante, com Pulso: as Habilidades de Pulso (com o aprimoramento de Pulso de Brasa). */
  @IsOptional()
  @IsArray({ message: 'Habilidades inválidas' })
  @ArrayMaxSize(L.abilities, { message: `Até ${L.abilities} Habilidades de Pulso` })
  @ValidateNested({ each: true })
  @Type(() => CreatureAbilityDto)
  abilities?: CreatureAbilityDto[]
}

/** NPC do Mestre: sistema, nome, imagem (rota própria), ocupação, personalidade, Vida, Movimento, DES e a ficha de NPC. */
export class CreateNpcDto extends NpcSheetDto {
  /** Mundo do NPC (um mundo seu); `null` tira do mundo. Na edição, sem ele continua o mesmo. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt({ message: 'Escolha um mundo' })
  @Min(1, { message: 'Escolha um mundo' })
  worldId?: number | null

  /** Sistema do NPC (sem ele, o RPG Maker; na edição, continua o mesmo). A mesa só aceita NPCs do sistema dela. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Escolha um sistema de RPG' })
  @Min(1, { message: 'Escolha um sistema de RPG' })
  systemId?: number

  /**
   * Fora do RPG Maker: valores da ficha de NPC do sistema (`{ [campo]: número | texto | { current, max } }`),
   * conferidos contra os campos dela no service. Sem ele, a edição mantém os atuais.
   */
  @ApiPropertyOptional()
  @IsOptional()
  @IsObject({ message: 'Ficha de NPC do sistema inválida' })
  systemSheet?: Record<string, unknown>

  /** Vilão, Aliado ou Neutro (sem ela, Neutro; na edição, continua a mesma). */
  @ApiPropertyOptional({ enum: NPC_CATEGORIES })
  @IsOptional()
  @IsIn(NPC_CATEGORIES, { message: 'Escolha a categoria: Vilão, Aliado ou Neutro' })
  category?: NpcCategory

  @Trim()
  @IsString({ message: 'Dê um nome ao NPC' })
  @IsNotEmpty({ message: 'Dê um nome ao NPC' })
  @MaxLength(E.name, { message: `O nome deve ter no máximo ${E.name} caracteres` })
  name: string

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Ocupação inválida' })
  @MaxLength(E.occupation, { message: `Ocupação com até ${E.occupation} caracteres` })
  occupation?: string

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Personalidade inválida' })
  @MaxLength(E.personality, { message: `Personalidade com até ${E.personality} caracteres` })
  personality?: string

  /** Vida (digitada). */
  @ApiPropertyOptional({ minimum: E.minHp, maximum: E.maxHp })
  @IsOptional()
  @IsInt({ message: 'Vida inválida' })
  @Min(E.minHp, { message: 'A Vida precisa ser pelo menos 1' })
  @Max(E.maxHp, { message: 'Vida alta demais' })
  maxHp?: number

  /** Movimento (digitado); `null` = em branco. */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt({ message: 'Movimento inválido' })
  @Min(0, { message: 'Movimento inválido' })
  @Max(E.movement, { message: 'Movimento alto demais' })
  movement?: number | null

  /** DES: o teste de iniciativa na mesa (padrão 10). */
  @ApiPropertyOptional({ minimum: 0, maximum: E.dexterity })
  @IsOptional()
  @IsInt({ message: 'DES inválida' })
  @Min(0, { message: 'DES inválida' })
  @Max(E.dexterity, { message: 'DES alta demais' })
  dexterity?: number
}

export class UpdateNpcDto extends PartialType(CreateNpcDto) {}
