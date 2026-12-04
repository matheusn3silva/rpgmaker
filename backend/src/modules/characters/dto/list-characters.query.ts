import { Type } from 'class-transformer'
import { IsInt, IsOptional, Max, Min } from 'class-validator'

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
}
