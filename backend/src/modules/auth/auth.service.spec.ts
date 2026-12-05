import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Prisma, User } from '@prisma/client'
import { PasswordHasher } from '../../common/security/password-hasher'
import type { AppConfigService } from '../../config/app-config.service'
import type { PrismaService } from '../../prisma/prisma.service'
import type { MailService } from '../mail/mail.service'
import type { UsersService } from '../users/users.service'
import { AuthService, INVALID_CREDENTIALS } from './auth.service'

const hasher = new PasswordHasher()

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    name: 'Ana',
    email: 'ana@test.com',
    password: '',
    verified: true,
    verificationToken: null,
    resetPasswordToken: null,
    resetPasswordExpires: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

function setup(user: User | null) {
  const prisma = { user: { create: jest.fn(), update: jest.fn(), findFirst: jest.fn() } }
  const users = { findByEmail: jest.fn().mockResolvedValue(user) }
  const mail = { send: jest.fn().mockResolvedValue(undefined) }
  const config = { frontendUrl: 'http://front' }
  const jwt = new JwtService({ secret: 'test' })

  const service = new AuthService(
    prisma as unknown as PrismaService,
    users as unknown as UsersService,
    hasher,
    jwt,
    mail as unknown as MailService,
    config as unknown as AppConfigService,
  )
  return { service, prisma, mail, jwt }
}

describe('AuthService.login', () => {
  it('devolve um JWT com id e e-mail para credenciais válidas', async () => {
    const user = makeUser({ password: await hasher.hash('senha123') })
    const { service, jwt } = setup(user)

    const token = await service.login('ana@test.com', 'senha123')

    expect(jwt.verify(token)).toMatchObject({ id: 1, email: 'ana@test.com' })
  })

  it('usuário inexistente e senha errada geram o MESMO erro', async () => {
    const user = makeUser({ password: await hasher.hash('senha123') })

    await expect(setup(null).service.login('x@test.com', 'a')).rejects.toThrow(
      new UnauthorizedException(INVALID_CREDENTIALS),
    )
    await expect(setup(user).service.login('ana@test.com', 'errada')).rejects.toThrow(
      new UnauthorizedException(INVALID_CREDENTIALS),
    )
  })

  it('só informa "e-mail não verificado" depois de validar a senha', async () => {
    const user = makeUser({ verified: false, password: await hasher.hash('senha123') })
    const { service } = setup(user)

    await expect(service.login('ana@test.com', 'errada')).rejects.toBeInstanceOf(UnauthorizedException)
    await expect(service.login('ana@test.com', 'senha123')).rejects.toBeInstanceOf(ForbiddenException)
  })

  it('conta do Google (sem senha) não entra por senha', async () => {
    const { service } = setup(makeUser({ password: '' }))
    await expect(service.login('ana@test.com', '')).rejects.toBeInstanceOf(UnauthorizedException)
  })
})

describe('AuthService.register', () => {
  const dto = { name: 'Ana', email: 'ana@test.com', password: 'senha123' }

  it('converte e-mail duplicado em 400', async () => {
    const { service, prisma } = setup(null)
    prisma.user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'test' }),
    )

    await expect(service.register(dto)).rejects.toThrow(new BadRequestException('Este e-mail já está em uso.'))
  })

  it('não falha o cadastro se o e-mail não puder ser enviado', async () => {
    const { service, mail } = setup(null)
    mail.send.mockRejectedValue(new Error('Resend fora do ar'))

    await expect(service.register(dto)).resolves.toBeUndefined()
    expect(mail.send).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'ana@test.com', html: expect.stringContaining('http://front/verify-email?token=') }),
    )
  })
})

describe('AuthService.forgotPassword', () => {
  it('não faz nada (nem revela) para e-mail inexistente', async () => {
    const { service, prisma, mail } = setup(null)
    await service.forgotPassword('ninguem@test.com')
    expect(prisma.user.update).not.toHaveBeenCalled()
    expect(mail.send).not.toHaveBeenCalled()
  })
})
