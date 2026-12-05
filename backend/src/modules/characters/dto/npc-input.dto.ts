import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator'
import {
  NPC_IMPORTANCES,
  NPC_LIMITS as L,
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

export class NpcAttackDto {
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

  @IsOptional() @IsString() @MaxLength(L.longText, long('Notas do Mestre'))
  notes?: string

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt({ message: 'Defesa deve ser um número inteiro' })
  @Min(0, { message: 'Defesa não pode ser negativa' })
  @Max(L.maxStat, { message: `Defesa até ${L.maxStat}` })
  defense?: number | null

  @IsOptional()
  @IsArray({ message: 'Ataques inválidos' })
  @ArrayMaxSize(L.attacks, { message: `Até ${L.attacks} ataques` })
  @ValidateNested({ each: true })
  @Type(() => NpcAttackDto)
  attacks?: NpcAttackDto[]
}
