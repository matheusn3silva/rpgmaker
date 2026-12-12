import { Type } from 'class-transformer'
import {
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator'
import { MAX_STATUS_VALUE } from '../domain/derived-stats'
import { Trim } from '../../../common/transformers/trim'
import { CHARACTER_KINDS, type CharacterKind } from '../domain/npc-sheet'
import { NpcSheetDto } from './npc-input.dto'

/** Mesma mensagem da API antiga (o frontend e os testes dependem dela). */
export const REQUIRED_FIELDS_MESSAGE = 'Nome, raça e classe são obrigatórios'

export class CharacterProficiencyInputDto {
  @IsInt({ message: 'Perícia inválida' })
  @Min(1, { message: 'Perícia inválida' })
  proficiencyId: number

  @IsInt({ message: 'O valor da perícia deve ser um número inteiro' })
  @Min(0, { message: 'O valor da perícia não pode ser negativo' })
  @Max(99, { message: 'O valor da perícia deve ser no máximo 99' })
  value: number
}

/**
 * Ficha completa do personagem (criação e edição).
 * O formato "achatado" (atributos e status no mesmo nível) é o mesmo que o frontend já envia.
 *
 * Observação: Vida, Centelha, Alma e Movimento NÃO fazem parte do DTO — são calculados
 * no servidor a partir dos atributos (`domain/derived-stats.ts`). Se vierem, são descartados.
 */
export class CharacterInputDto {
  // ── Dados gerais ─────────────────────────────────────
  @Trim()
  @IsString({ message: REQUIRED_FIELDS_MESSAGE })
  @IsNotEmpty({ message: REQUIRED_FIELDS_MESSAGE })
  @MaxLength(50, { message: 'O nome deve ter no máximo 50 caracteres' })
  name: string

  @Trim()
  @IsString({ message: REQUIRED_FIELDS_MESSAGE })
  @IsNotEmpty({ message: REQUIRED_FIELDS_MESSAGE })
  @MaxLength(30, { message: 'A raça deve ter no máximo 30 caracteres' })
  race: string

  /** Arquétipo: obrigatório só quando o sistema da ficha usa o Arquétipo (senão é ignorado). */
  @IsOptional()
  @IsInt({ message: 'Escolha o arquétipo' })
  @Min(1, { message: 'Escolha o arquétipo' })
  classId?: number | null

  /** Grau do personagem (começa em 0) */
  @IsOptional()
  @IsInt({ message: 'O grau deve ser um número inteiro' })
  @Min(0, { message: 'O grau não pode ser negativo' })
  level?: number

  @IsOptional()
  @IsInt({ message: 'A idade deve ser um número inteiro' })
  @Min(0, { message: 'A idade não pode ser negativa' })
  age?: number

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(50, { message: 'A personalidade deve ter no máximo 50 caracteres' })
  personality?: string

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(50, { message: 'A ocupação deve ter no máximo 50 caracteres' })
  occupation?: string

  /** História em Markdown */
  @IsOptional()
  @Trim()
  @IsString()
  history?: string

  /** Moedas Luminar */
  @IsOptional()
  @IsInt({ message: 'As moedas devem ser um número inteiro' })
  @Min(0, { message: 'As moedas não podem ser negativas' })
  coins?: number

  /** Altura em metros */
  @IsOptional()
  @IsNumber({}, { message: 'Altura inválida' })
  @Min(0, { message: 'Altura inválida' })
  height?: number

  /** Peso em kg */
  @IsOptional()
  @IsNumber({}, { message: 'Peso inválido' })
  @Min(0, { message: 'Peso inválido' })
  weight?: number

  // ── Atributos (padrão 10) ────────────────────────────
  @IsOptional() @IsInt({ message: 'Atributo inválido' }) @Min(0, { message: 'Atributo inválido' })
  strength?: number

  @IsOptional() @IsInt({ message: 'Atributo inválido' }) @Min(0, { message: 'Atributo inválido' })
  dexterity?: number

  @IsOptional() @IsInt({ message: 'Atributo inválido' }) @Min(0, { message: 'Atributo inválido' })
  constitution?: number

  @IsOptional() @IsInt({ message: 'Atributo inválido' }) @Min(0, { message: 'Atributo inválido' })
  intelligence?: number

  @IsOptional() @IsInt({ message: 'Atributo inválido' }) @Min(0, { message: 'Atributo inválido' })
  education?: number

  @IsOptional() @IsInt({ message: 'Atributo inválido' }) @Min(0, { message: 'Atributo inválido' })
  presence?: number

  /** Tamanho (TAM) */
  @IsOptional() @IsInt({ message: 'Atributo inválido' }) @Min(0, { message: 'Atributo inválido' })
  size?: number

  @IsOptional() @IsInt({ message: 'Atributo inválido' }) @Min(0, { message: 'Atributo inválido' })
  power?: number

  // ── Status ───────────────────────────────────────────────────────────
  @IsOptional() @IsInt({ message: 'Status inválido' })
  initiative?: number

  // Vida, Centelha, Brasa, Alma e Movimento: o app calcula na criação; depois, o jogador edita.
  // Sem eles: na criação, o cálculo; na edição, o valor salvo continua.
  @IsOptional() @IsInt({ message: 'Status inválido' }) @Min(0, { message: 'Status não pode ser negativo' }) @Max(MAX_STATUS_VALUE, { message: `Status deve ser no máximo ${MAX_STATUS_VALUE}` })
  vitality?: number

  @IsOptional() @IsInt({ message: 'Status inválido' }) @Min(0, { message: 'Status não pode ser negativo' }) @Max(MAX_STATUS_VALUE, { message: `Status deve ser no máximo ${MAX_STATUS_VALUE}` })
  spark?: number

  @IsOptional() @IsInt({ message: 'Status inválido' }) @Min(0, { message: 'Status não pode ser negativo' }) @Max(MAX_STATUS_VALUE, { message: `Status deve ser no máximo ${MAX_STATUS_VALUE}` })
  embers?: number

  @IsOptional() @IsInt({ message: 'Status inválido' }) @Min(0, { message: 'Status não pode ser negativo' }) @Max(MAX_STATUS_VALUE, { message: `Status deve ser no máximo ${MAX_STATUS_VALUE}` })
  soul?: number

  @IsOptional() @IsInt({ message: 'Status inválido' }) @Min(0, { message: 'Status não pode ser negativo' }) @Max(MAX_STATUS_VALUE, { message: `Status deve ser no máximo ${MAX_STATUS_VALUE}` })
  movement?: number

  /** Sistema de RPG da ficha. Sem ele: na criação, o oficial; na edição, continua o mesmo. */
  @IsOptional()
  @IsInt({ message: 'Sistema de RPG inválido' })
  @Min(1, { message: 'Sistema de RPG inválido' })
  systemId?: number

  /** Mundo da ficha (um seu ou o de uma mesa onde você joga); `null` tira do mundo. Sem ele: na criação, sem mundo; na edição, continua o mesmo. */
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt({ message: 'Escolha um mundo' })
  @Min(1, { message: 'Escolha um mundo' })
  worldId?: number | null

  /**
   * Valores dos campos próprios do sistema (`{ [campo]: número | texto | { current, max } }`),
   * conferidos contra os campos do sistema no service. Sem ele, a edição mantém os atuais.
   */
  @IsOptional()
  @IsObject({ message: 'Ficha do sistema inválida' })
  systemSheet?: Record<string, unknown>

  // ── Tipo: Personagem ou NPC ──────────────────────────
  /** Padrão: PERSONAGEM. */
  @IsOptional()
  @IsIn(CHARACTER_KINDS as unknown as string[], { message: 'Tipo inválido: use Personagem ou NPC' })
  kind?: CharacterKind

  /** Ficha de NPC; ignorada quando o tipo é Personagem. */
  @IsOptional()
  @ValidateNested()
  @Type(() => NpcSheetDto)
  npc?: NpcSheetDto | null

  // ── Perícias ─────────────────────────────────────────
  @IsOptional()
  @IsArray({ message: 'Perícias inválidas' })
  @ValidateNested({ each: true })
  @Type(() => CharacterProficiencyInputDto)
  proficiencies?: CharacterProficiencyInputDto[]
}
