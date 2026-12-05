import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator'
import { MIN_PASSWORD_LENGTH } from '../../../common/security/password-hasher'
import { Trim } from '../../../common/transformers/trim'

export class UpdateNameDto {
  @Trim()
  @IsString({ message: 'Nome inválido' })
  @IsNotEmpty({ message: 'Nome inválido' })
  @MaxLength(150, { message: 'O nome deve ter no máximo 150 caracteres' })
  name: string
}

export class ChangePasswordDto {
  @IsString({ message: 'Dados inválidos' })
  @IsNotEmpty({ message: 'Dados inválidos' })
  currentPassword: string

  @IsString({ message: 'Dados inválidos' })
  @MinLength(MIN_PASSWORD_LENGTH, {
    message: `A nova senha deve ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres`,
  })
  newPassword: string
}
