import { Injectable } from '@nestjs/common'
import * as bcrypt from 'bcrypt'

export const MIN_PASSWORD_LENGTH = 6
const SALT_ROUNDS = 10

/** Hash e verificação de senhas (bcrypt), isolados para facilitar testes e trocas futuras. */
@Injectable()
export class PasswordHasher {
  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, SALT_ROUNDS)
  }

  /** Contas criadas pelo Google têm senha vazia e nunca batem com nenhuma senha. */
  async verify(plain: string, hash: string): Promise<boolean> {
    if (!hash) return false
    return bcrypt.compare(plain, hash)
  }
}
