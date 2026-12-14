import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { ArrayMaxSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator'
import { Trim } from '../../../common/transformers/trim'
import { DICE_LIMITS } from '../domain/dice'
import { SKILL_TARGETS_MAX } from '../domain/skill-targeting'
import { TEST_MODES, type TestMode } from '../../systems/domain/test-rules'
import { ATTRIBUTE_KEYS, type AttributeKey } from '../../characters/domain/attributes'
import { MAX_STATUS_VALUE } from '../../characters/domain/derived-stats'

export const SKILL_ORIGINS = ['class', 'character'] as const
export type SkillOrigin = (typeof SKILL_ORIGINS)[number]

export const MESSAGE_MAX = 500
export const INVENTORY_MAX = 5000

export class SendMessageDto {
  @Trim()
  @IsString({ message: 'Mensagem inválida' })
  @IsNotEmpty({ message: 'Escreva uma mensagem' })
  @MaxLength(MESSAGE_MAX, { message: `Mensagens de até ${MESSAGE_MAX} caracteres` })
  text: string

  /** Falar em nome de uma peça sua (ex.: "Iris usou Lâmina Sombria"). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Peça inválida' })
  @Min(1, { message: 'Peça inválida' })
  tokenId?: number
}

export class ListMessagesQuery {
  @ApiPropertyOptional({ description: 'Mensagens com id menor que este (página anterior)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Página inválida' })
  @Min(1, { message: 'Página inválida' })
  before?: number
}

/**
 * Rolagem. Uma destas formas:
 *  - `formula` (+ `label`): rolagem livre, opcionalmente em nome de uma peça (`tokenId`);
 *  - `tokenId` + `proficiencyId` ou `attribute` (+ `mode`): teste de perícia/atributo
 *    (1d20 contra a tabela do sistema; o servidor busca o valor na ficha);
 *  - `tokenId` + `sheetField` (+ `mode`): teste de um atributo/perícia da ficha própria do sistema;
 *  - `tokenId` + `macroId`: rolagem pronta do personagem;
 *  - `tokenId` + `skillId` + `skillOrigin`: usar habilidade (gasta a Centelha
 *    e rola o dano da descrição, sem teste; `domain/skill-use.ts`).
 */
export class RollDto {
  @ApiPropertyOptional({ example: '2d6+3' })
  @ValidateIf(
    (dto: RollDto) =>
      dto.proficiencyId === undefined &&
      dto.attribute === undefined &&
      dto.sheetField === undefined &&
      dto.macroId === undefined &&
      dto.skillId === undefined,
  )
  @IsString({ message: 'Digite uma rolagem, como 1d20+3' })
  @IsNotEmpty({ message: 'Digite uma rolagem, como 1d20+3' })
  @MaxLength(DICE_LIMITS.maxLength, { message: 'Rolagem longa demais' })
  formula?: string

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Nome da rolagem inválido' })
  @MaxLength(60, { message: 'Nome da rolagem com até 60 caracteres' })
  label?: string

  @ApiPropertyOptional()
  @ValidateIf(
    (dto: RollDto) =>
      dto.tokenId !== undefined ||
      dto.proficiencyId !== undefined ||
      dto.attribute !== undefined ||
      dto.sheetField !== undefined ||
      dto.macroId !== undefined ||
      dto.skillId !== undefined,
  )
  @IsInt({ message: 'Escolha o personagem que rola' })
  @Min(1, { message: 'Peça inválida' })
  tokenId?: number

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Perícia inválida' })
  @Min(1, { message: 'Perícia inválida' })
  proficiencyId?: number

  @ApiPropertyOptional({ enum: ATTRIBUTE_KEYS })
  @IsOptional()
  @IsIn(ATTRIBUTE_KEYS as unknown as string[], { message: 'Atributo inválido' })
  attribute?: AttributeKey

  /** Campo (atributo ou perícia) da ficha própria do sistema. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Campo da ficha inválido' })
  @MaxLength(20, { message: 'Campo da ficha inválido' })
  sheetField?: string

  /** Lista da ficha: a linha (0 = a primeira) e a coluna Rolagem que rola. */
  @ApiPropertyOptional({ minimum: 0 })
  @ValidateIf((dto: RollDto) => dto.sheetField !== undefined && dto.listColumn !== undefined)
  @IsInt({ message: 'Linha da lista inválida' })
  @Min(0, { message: 'Linha da lista inválida' })
  listRow?: number

  @ApiPropertyOptional()
  @IsOptional()
  @IsString({ message: 'Coluna da lista inválida' })
  @MaxLength(20, { message: 'Coluna da lista inválida' })
  listColumn?: string

  /** Teste normal, com vantagem (2d20, fica o maior) ou desvantagem (fica o menor). */
  @ApiPropertyOptional({ enum: TEST_MODES, default: 'NORMAL' })
  @IsOptional()
  @IsIn(TEST_MODES as unknown as string[], { message: 'Escolha: normal, vantagem ou desvantagem' })
  mode?: TestMode

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Rolagem pronta inválida' })
  @Min(1, { message: 'Rolagem pronta inválida' })
  macroId?: number

  /** Habilidade usada: da classe (`class`) ou criada pelo jogador (`character`). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt({ message: 'Habilidade inválida' })
  @Min(1, { message: 'Habilidade inválida' })
  skillId?: number

  @ApiPropertyOptional({ enum: SKILL_ORIGINS })
  @ValidateIf((dto: RollDto) => dto.skillId !== undefined)
  @IsIn(SKILL_ORIGINS as unknown as string[], { message: 'Habilidade inválida' })
  skillOrigin?: SkillOrigin

  /** Usar a habilidade aprimorada: gasta também a Brasa (`emberCost`) e usa o dano do aprimoramento. */
  @ApiPropertyOptional()
  @ValidateIf((dto: RollDto) => dto.skillId !== undefined && dto.upgrade !== undefined)
  @IsBoolean({ message: 'Aprimoramento inválido' })
  upgrade?: boolean

  /** Habilidade com alvos: as peças afetadas (dano/cura rolados e o efeito da habilidade em cada uma). */
  @ApiPropertyOptional({ type: [Number] })
  @ValidateIf((dto: RollDto) => dto.skillId !== undefined && dto.targetTokenIds !== undefined)
  @IsArray({ message: 'Alvos inválidos' })
  @ArrayMaxSize(SKILL_TARGETS_MAX, { message: `Escolha até ${SKILL_TARGETS_MAX} peças de uma vez` })
  @IsInt({ each: true, message: 'Alvo inválido' })
  @Min(1, { each: true, message: 'Alvo inválido' })
  targetTokenIds?: number[]
}

export class UpdateInventoryDto {
  @IsString({ message: 'Inventário inválido' })
  @MaxLength(INVENTORY_MAX, { message: `O inventário pode ter até ${INVENTORY_MAX} caracteres` })
  inventory: string
}

export class CreateMacroDto {
  @Trim()
  @IsString({ message: 'Dê um nome à rolagem' })
  @IsNotEmpty({ message: 'Dê um nome à rolagem' })
  @MaxLength(60, { message: 'Nome com até 60 caracteres' })
  name: string

  @Trim()
  @IsString({ message: 'Digite a rolagem, como 1d20+3' })
  @IsNotEmpty({ message: 'Digite a rolagem, como 1d20+3' })
  @MaxLength(DICE_LIMITS.maxLength, { message: 'Rolagem longa demais' })
  formula: string
}

const STATUS_MESSAGE = `Digite um número inteiro entre 0 e ${MAX_STATUS_VALUE}`

/** Máximos da ficha (dono ou Mestre, na mesa). Só os enviados mudam. */
export class UpdateSheetStatusDto {
  @IsOptional() @IsInt({ message: STATUS_MESSAGE }) @Min(0, { message: STATUS_MESSAGE }) @Max(MAX_STATUS_VALUE, { message: STATUS_MESSAGE })
  vitality?: number

  @IsOptional() @IsInt({ message: STATUS_MESSAGE }) @Min(0, { message: STATUS_MESSAGE }) @Max(MAX_STATUS_VALUE, { message: STATUS_MESSAGE })
  spark?: number

  @IsOptional() @IsInt({ message: STATUS_MESSAGE }) @Min(0, { message: STATUS_MESSAGE }) @Max(MAX_STATUS_VALUE, { message: STATUS_MESSAGE })
  embers?: number

  @IsOptional() @IsInt({ message: STATUS_MESSAGE }) @Min(0, { message: STATUS_MESSAGE }) @Max(MAX_STATUS_VALUE, { message: STATUS_MESSAGE })
  soul?: number

  @IsOptional() @IsInt({ message: STATUS_MESSAGE }) @Min(0, { message: STATUS_MESSAGE }) @Max(MAX_STATUS_VALUE, { message: STATUS_MESSAGE })
  movement?: number
}

/** Recurso da ficha própria do sistema (ex.: Sanidade): o valor atual, entre 0 e o máximo. */
export class UpdateSheetResourceDto {
  @IsString({ message: 'Campo da ficha inválido' })
  @IsNotEmpty({ message: 'Campo da ficha inválido' })
  @MaxLength(20, { message: 'Campo da ficha inválido' })
  field: string

  @IsInt({ message: 'Digite um número inteiro' })
  current: number
}
