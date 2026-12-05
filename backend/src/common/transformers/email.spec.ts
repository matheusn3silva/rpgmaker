import { plainToInstance } from 'class-transformer'
import { EmailDto } from '../../modules/auth/dto/auth-input.dto'
import { normalizeEmail } from './email'

describe('normalizeEmail', () => {
  it('tira espaços e deixa em minúsculas', () => {
    expect(normalizeEmail('  Ana.Silva@Gmail.COM ')).toBe('ana.silva@gmail.com')
  })

  it('os DTOs de autenticação já recebem o e-mail normalizado', () => {
    expect(plainToInstance(EmailDto, { email: ' Ana@X.com ' }).email).toBe('ana@x.com')
  })
})
