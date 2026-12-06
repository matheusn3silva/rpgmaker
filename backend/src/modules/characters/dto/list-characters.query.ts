import { Type } from 'class-transformer'
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator'
import { CHARACTER_KINDS, type CharacterKind } from '../domain/npc-sheet'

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

  /** Só personagens ou só NPCs (sem o filtro, todos). */
  @IsOptional()
  @IsIn(CHARACTER_KINDS as unknown as string[], { message: 'Tipo inválido' })
  kind?: CharacterKind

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
}
