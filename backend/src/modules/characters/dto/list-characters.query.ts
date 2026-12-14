import { Type } from 'class-transformer'
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'
import { CHARACTER_SEARCH_MAX } from '../domain/list-filter'

export class ListCharactersQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Página inválida' })
  @Min(1, { message: 'Página inválida' })
  page: number = 1

  /** Itens por página (máximo 50) */
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limite inválido' })
  @Min(1, { message: 'Limite inválido' })
  @Max(50, { message: 'O limite máximo é 50 por página' })
  limit: number = 6

  /** Só as fichas de um sistema de RPG. */
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Sistema de RPG inválido' })
  @Min(1, { message: 'Sistema de RPG inválido' })
  systemId?: number

  /** Só as fichas de um mundo (`0` = as sem mundo). */
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Mundo inválido' })
  @Min(0, { message: 'Mundo inválido' })
  worldId?: number

  /** Parte do nome (sem diferenciar maiúsculas). */
  @IsOptional()
  @IsString({ message: 'Busca inválida' })
  @MaxLength(CHARACTER_SEARCH_MAX, { message: `A busca pode ter até ${CHARACTER_SEARCH_MAX} letras` })
  search?: string
}
