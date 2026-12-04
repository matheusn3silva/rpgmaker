import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min, ValidateIf } from 'class-validator'
import { Trim } from '../../../common/transformers/trim'

export class CreateTableDto {
  @Trim()
  @IsString({ message: 'Informe o nome da mesa' })
  @IsNotEmpty({ message: 'Informe o nome da mesa' })
  @MaxLength(80, { message: 'O nome da mesa deve ter no máximo 80 caracteres' })
  name: string

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  @IsString({ message: 'Descrição inválida' })
  @MaxLength(500, { message: 'A descrição deve ter no máximo 500 caracteres' })
  description?: string
}

/** Edição: mesmos campos (o PATCH envia o que mudou; descrição vazia apaga). */
export class UpdateTableDto extends CreateTableDto {}

export class JoinTableDto {
  @IsString({ message: 'Informe o código do convite' })
  @IsNotEmpty({ message: 'Informe o código do convite' })
  @MaxLength(32, { message: 'Convite inválido' })
  code: string
}

export class SelectCharacterDto {
  /** `null` = não levar personagem (ex.: o Mestre). */
  @ValidateIf((_, value) => value !== null)
  @IsInt({ message: 'Personagem inválido' })
  @Min(1, { message: 'Personagem inválido' })
  characterId: number | null
}
