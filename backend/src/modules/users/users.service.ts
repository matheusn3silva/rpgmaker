import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common'
import { normalizeEmail } from '../../common/transformers/email'
import type { User } from '@prisma/client'
import { PasswordHasher } from '../../common/security/password-hasher'
import { PrismaService } from '../../prisma/prisma.service'

const USER_NOT_FOUND = 'Usuário não encontrado'

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hasher: PasswordHasher,
  ) {}

  /**
   * Conta pelo e-mail, sem diferenciar maiúsculas. Os e-mails são salvos em minúsculas
   * (migration 20261212000000); a busca sem diferenciar cobre contas antigas que a
   * migration não pôde converter (duas contas com o mesmo e-mail em caixas diferentes).
   */
  async findByEmail(email: string): Promise<User | null> {
    const normalized = normalizeEmail(email)
    return (
      (await this.prisma.user.findUnique({ where: { email: normalized } })) ??
      this.prisma.user.findFirst({ where: { email: { equals: normalized, mode: 'insensitive' } }, orderBy: { id: 'asc' } })
    )
  }

  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true, verified: true },
    })
    if (!user) throw new NotFoundException(USER_NOT_FOUND)
    return user
  }

  async updateName(userId: number, name: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { name } })
  }

  async changePassword(userId: number, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new NotFoundException(USER_NOT_FOUND)

    const valid = await this.hasher.verify(currentPassword, user.password)
    if (!valid) throw new UnauthorizedException('Senha atual incorreta')

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: await this.hasher.hash(newPassword) },
    })
  }

  /** Login com Google: reaproveita a conta pelo e-mail ou cria uma já verificada (sem senha). */
  async findOrCreateGoogleUser(email: string, name: string): Promise<User> {
    const existing = await this.findByEmail(email)
    if (existing) return existing

    return this.prisma.user.create({
      data: { email: normalizeEmail(email), name, password: '', verified: true },
    })
  }
}
