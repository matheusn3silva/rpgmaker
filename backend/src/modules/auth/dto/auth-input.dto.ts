import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator'
import { MIN_PASSWORD_LENGTH } from '../../../common/security/password-hasher'
import { NormalizeEmail } from '../../../common/transformers/email'
import { Trim } from '../../../common/transformers/trim'

const INVALID_DATA = 'Dados inválidos'
const PASSWORD_TOO_SHORT = `A senha deve ter no mínimo ${MIN_PASSWORD_LENGTH} caracteres`

export class RegisterDto {
  @Trim()
  @IsString({ message: INVALID_DATA })
  @IsNotEmpty({ message: INVALID_DATA })
  @MaxLength(150, { message: 'O nome deve ter no máximo 150 caracteres' })
  name: string

  @NormalizeEmail()
  @IsEmail({}, { message: 'E-mail inválido' })
  @MaxLength(254, { message: 'E-mail inválido' })
  email: string

  @IsString({ message: INVALID_DATA })
  @MinLength(MIN_PASSWORD_LENGTH, { message: PASSWORD_TOO_SHORT })
  @MaxLength(72, { message: 'A senha deve ter no máximo 72 caracteres' }) // limite do bcrypt
  password: string
}

export class LoginDto {
  @NormalizeEmail()
  @IsString({ message: 'Informe e-mail e senha' })
  @IsNotEmpty({ message: 'Informe e-mail e senha' })
  email: string

  @IsString({ message: 'Informe e-mail e senha' })
  @IsNotEmpty({ message: 'Informe e-mail e senha' })
  password: string
}

export class EmailDto {
  @NormalizeEmail()
  @IsString({ message: INVALID_DATA })
  @IsNotEmpty({ message: INVALID_DATA })
  email: string
}

export class ResetPasswordDto {
  @IsString({ message: 'Dados inválidos.' })
  @IsNotEmpty({ message: 'Dados inválidos.' })
  token: string

  @IsString({ message: 'Dados inválidos.' })
  @MinLength(MIN_PASSWORD_LENGTH, { message: PASSWORD_TOO_SHORT })
  @MaxLength(72, { message: 'A senha deve ter no máximo 72 caracteres' })
  password: string
}
