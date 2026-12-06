import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Prisma, User } from '@prisma/client'
import type { JwtPayload } from '../../common/auth/authenticated-user'
import { hashEmailToken, newEmailToken } from '../../common/security/email-token'
import { PasswordHasher } from '../../common/security/password-hasher'
import { AppConfigService } from '../../config/app-config.service'
import { PrismaService } from '../../prisma/prisma.service'
import { MailContent, MailTemplates } from '../mail/mail-templates'
import { MailService } from '../mail/mail.service'
import { UsersService } from '../users/users.service'
import type { RegisterDto } from './dto/auth-input.dto'

/** Validade do link de redefinição de senha (o mesmo valor aparece no e-mail). */
export const RESET_TOKEN_TTL_MINUTES = 30

export const INVALID_CREDENTIALS = 'E-mail ou senha inválidos.'
export const GENERIC_RESEND_MESSAGE = 'Se o email existir, enviaremos a confirmação.'
export const GENERIC_FORGOT_MESSAGE = 'Se o email existir, enviaremos instruções.'

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly hasher: PasswordHasher,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
    private readonly config: AppConfigService,
  ) {}

  async me(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true },
    })
    if (!user) throw new NotFoundException('Usuário não encontrado')
    return user
  }

  async register(dto: RegisterDto): Promise<void> {
    const verification = newEmailToken()
    // Também pega contas antigas com o mesmo e-mail em outra caixa (ex.: "Ana@x.com")
    if (await this.users.findByEmail(dto.email)) throw new BadRequestException('Este e-mail já está em uso.')

    try {
      await this.prisma.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          password: await this.hasher.hash(dto.password),
          verified: false,
          verificationToken: verification.hash,
        },
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new BadRequestException('Este e-mail já está em uso.')
      }
      throw error
    }

    // Falha no e-mail não desfaz o cadastro: o usuário pode pedir reenvio
    await this.sendSafely(dto.email, MailTemplates.verifyEmail(dto.name, this.verificationLink(verification.token)))
  }

  /** Resposta sempre genérica: não revela se o e-mail existe. */
  async resendVerification(email: string): Promise<string> {
    const user = await this.users.findByEmail(email)
    if (!user) return GENERIC_RESEND_MESSAGE
    if (user.verified) return 'Email já verificado.'

    // O banco só tem o hash do código anterior: gera um novo (o link antigo deixa de valer)
    const verification = newEmailToken()
    await this.prisma.user.update({ where: { id: user.id }, data: { verificationToken: verification.hash } })

    await this.sendSafely(user.email, MailTemplates.resendVerification(this.verificationLink(verification.token)))
    return GENERIC_RESEND_MESSAGE
  }

  async verifyEmail(token: string): Promise<void> {
    const { count } = await this.prisma.user.updateMany({
      where: { verificationToken: hashEmailToken(token) },
      data: { verified: true, verificationToken: null },
    })
    if (count === 0) throw new BadRequestException('Token inválido ou expirado.')
  }

  /**
   * Valida credenciais e devolve o JWT da sessão.
   * A senha é conferida ANTES do status de verificação e "usuário inexistente" e
   * "senha errada" têm a mesma resposta — assim não dá para descobrir quais e-mails têm conta.
   */
  async login(email: string, password: string): Promise<string> {
    const user = await this.users.findByEmail(email)
    const valid = user ? await this.hasher.verify(password, user.password) : false

    if (!user || !valid) throw new UnauthorizedException(INVALID_CREDENTIALS)

    if (!user.verified) {
      throw new ForbiddenException({ message: 'Email não verificado.', code: 'EMAIL_NOT_VERIFIED' })
    }

    return this.signToken(user)
  }

  signToken(user: Pick<User, 'id' | 'email'>): string {
    const payload: JwtPayload = { id: user.id, email: user.email }
    return this.jwt.sign(payload)
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.users.findByEmail(email)
    if (!user) return

    const { token, hash } = newEmailToken()
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: hash,
        resetPasswordExpires: new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000),
      },
    })

    const link = `${this.config.frontendUrl}/reset-password?token=${token}`
    await this.sendSafely(user.email, MailTemplates.resetPassword(link, RESET_TOKEN_TTL_MINUTES))
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: { resetPasswordToken: hashEmailToken(token), resetPasswordExpires: { gt: new Date() } },
    })
    if (!user) throw new BadRequestException('Token inválido ou expirado.')

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: await this.hasher.hash(password),
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    })
  }

  private verificationLink(token: string): string {
    return `${this.config.frontendUrl}/verify-email?token=${token}`
  }

  /** Erro de e-mail é logado, mas não derruba a operação (cadastro, reenvio, redefinição). */
  private async sendSafely(to: string, content: MailContent): Promise<void> {
    try {
      await this.mail.send({ to, ...content })
    } catch (error) {
      this.logger.error(`Falha ao enviar e-mail para ${to}: ${(error as Error).message}`)
    }
  }
}
