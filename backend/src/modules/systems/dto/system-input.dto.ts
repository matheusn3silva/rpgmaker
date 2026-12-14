import { ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator'
import { BASE_PARTS } from '../domain/base-parts'
import { Trim } from '../../../common/transformers/trim'
import { SYSTEM_LIMITS } from '../domain/system-policy'
import { TEST_RULES, type TestRule } from '../domain/test-rules'
import { SHEET_FIELD_TYPES, SHEET_LIMITS, type SheetFieldType } from '../domain/sheet-template'

export class QuickRollDto {
  @Trim()
  @IsString({ message: 'Dê um nome para cada rolagem rápida' })
  @IsNotEmpty({ message: 'Dê um nome para cada rolagem rápida' })
  @MaxLength(SYSTEM_LIMITS.quickRollName, { message: `Nomes de rolagem com até ${SYSTEM_LIMITS.quickRollName} caracteres` })
  name: string

  @Trim()
  @IsString({ message: 'Digite a rolagem, como 1d20+3' })
  @IsNotEmpty({ message: 'Digite a rolagem, como 1d20+3' })
  @MaxLength(SYSTEM_LIMITS.quickRollFormula, { message: 'Rolagem longa demais' })
  formula: string
}

/** Campo da ficha do sistema. Sem `id` (campo novo), o servidor cria um. */
export class SheetFieldDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Campo inválido' })
  @MaxLength(20, { message: 'Campo inválido' })
  id?: string

  @Trim()
  @IsString({ message: 'Dê um nome para cada campo da ficha' })
  @IsNotEmpty({ message: 'Dê um nome para cada campo da ficha' })
  @MaxLength(SHEET_LIMITS.label, { message: `Nomes de campo com até ${SHEET_LIMITS.label} caracteres` })
  label: string

  @IsIn(SHEET_FIELD_TYPES, { message: 'Escolha o tipo de cada campo' })
  type: SheetFieldType

  /** Perícia: id do atributo dela (na mesma lista). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Atributo da perícia inválido' })
  @MaxLength(20, { message: 'Atributo da perícia inválido' })
  attribute?: string | null

  /** Escolha: as opções (o servidor tira as vazias e as repetidas). */
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray({ message: 'Escreva as opções da escolha' })
  @ArrayMaxSize(SHEET_LIMITS.options, { message: `Até ${SHEET_LIMITS.options} opções em cada escolha` })
  @IsString({ each: true, message: 'Escreva as opções da escolha' })
  @MaxLength(SHEET_LIMITS.option, { each: true, message: `Opções com até ${SHEET_LIMITS.option} caracteres` })
  options?: string[]

  /** Marcas: quantas bolinhas (padrão 3). */
  @ApiPropertyOptional({ minimum: 1, maximum: SHEET_LIMITS.marks })
  @IsOptional()
  @IsInt({ message: `De 1 a ${SHEET_LIMITS.marks} marcas` })
  @Min(1, { message: `De 1 a ${SHEET_LIMITS.marks} marcas` })
  @Max(SHEET_LIMITS.marks, { message: `De 1 a ${SHEET_LIMITS.marks} marcas` })
  marks?: number

  /** Calculado e Rolagem: a fórmula, com os campos entre chaves (`({FOR} - 10) / 2`, `1d20 + {FOR}`). */
  @ApiPropertyOptional({ maxLength: SHEET_LIMITS.formula })
  @IsOptional()
  @IsString({ message: 'Escreva a fórmula' })
  @MaxLength(SHEET_LIMITS.formula, { message: `Fórmulas com até ${SHEET_LIMITS.formula} caracteres` })
  formula?: string

  /** Lista: as colunas `{ id?, label, type: TEXTO | NUMERO | ROLAGEM }` (o domínio confere cada uma). */
  @ApiPropertyOptional({ type: 'array', items: { type: 'object' } })
  @IsOptional()
  @IsArray({ message: 'Crie as colunas da lista' })
  @ArrayMaxSize(SHEET_LIMITS.columns, { message: `Até ${SHEET_LIMITS.columns} colunas em cada lista` })
  columns?: { id?: string; label: string; type: string }[]
}

export class CreateSystemDto {
  @Trim()
  @IsString({ message: 'Dê um nome ao sistema' })
  @IsNotEmpty({ message: 'Dê um nome ao sistema' })
  @MaxLength(SYSTEM_LIMITS.name, { message: `O nome deve ter no máximo ${SYSTEM_LIMITS.name} caracteres` })
  name: string

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Descrição inválida' })
  @MaxLength(SYSTEM_LIMITS.description, { message: `A descrição deve ter no máximo ${SYSTEM_LIMITS.description} caracteres` })
  description?: string

  /** Livro de regras em Markdown. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Regras inválidas' })
  @MaxLength(SYSTEM_LIMITS.rules, { message: `As regras devem ter no máximo ${SYSTEM_LIMITS.rules} caracteres` })
  rules?: string

  @ApiPropertyOptional({ enum: TEST_RULES })
  @IsOptional()
  @IsIn(TEST_RULES, { message: 'Escolha uma regra de teste da lista' })
  testRule?: TestRule

  @ApiPropertyOptional({ type: [QuickRollDto] })
  @IsOptional()
  @IsArray({ message: 'Rolagens rápidas inválidas' })
  @ArrayMaxSize(SYSTEM_LIMITS.quickRolls, { message: `Use no máximo ${SYSTEM_LIMITS.quickRolls} rolagens rápidas` })
  @ValidateNested({ each: true })
  @Type(() => QuickRollDto)
  quickRolls?: QuickRollDto[]

  /** Campos próprios da ficha (somados à ficha base do RPG Maker). */
  @ApiPropertyOptional({ type: [SheetFieldDto] })
  @IsOptional()
  @IsArray({ message: 'Campos da ficha inválidos' })
  @ArrayMaxSize(SHEET_LIMITS.fields, { message: `A ficha pode ter até ${SHEET_LIMITS.fields} campos` })
  @ValidateNested({ each: true })
  @Type(() => SheetFieldDto)
  sheetFields?: SheetFieldDto[]

  /** Ficha de NPC do sistema (os mesmos tipos de campo). O RPG Maker usa a ficha de NPC do PDF. */
  @ApiPropertyOptional({ type: [SheetFieldDto] })
  @IsOptional()
  @IsArray({ message: 'Campos da ficha de NPC inválidos' })
  @ArrayMaxSize(SHEET_LIMITS.fields, { message: `A ficha de NPC pode ter até ${SHEET_LIMITS.fields} campos` })
  @ValidateNested({ each: true })
  @Type(() => SheetFieldDto)
  npcFields?: SheetFieldDto[]

  /** Partes da ficha base do RPG Maker que o sistema usa (vazio = só os campos próprios). */
  @ApiPropertyOptional({ enum: BASE_PARTS, isArray: true })
  @IsOptional()
  @IsArray({ message: 'Partes da ficha inválidas' })
  @ArrayMaxSize(BASE_PARTS.length, { message: 'Partes da ficha inválidas' })
  @IsIn(BASE_PARTS, { each: true, message: 'Parte da ficha inválida' })
  baseParts?: string[]

  /** Sem os Atributos: id do campo Recurso que vira a Vida da peça na mesa (`null` = sem Vida). */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString({ message: 'Escolha um campo para a Vida na mesa' })
  @MaxLength(20, { message: 'Escolha um campo para a Vida na mesa' })
  lifeField?: string | null

  /** Atributo do sistema usado no teste de iniciativa (`null` = a DES da ficha base, ou 1d20 sem os Atributos). */
  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsString({ message: 'Escolha um atributo para a iniciativa' })
  @MaxLength(20, { message: 'Escolha um atributo para a iniciativa' })
  initiativeField?: string | null

  /** Público: aparece para todos e pode ser usado em qualquer mesa. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean({ message: 'Visibilidade inválida' })
  isPublic?: boolean
}

/** Edição: só os campos enviados mudam. */
export class UpdateSystemDto extends PartialType(CreateSystemDto) {}
