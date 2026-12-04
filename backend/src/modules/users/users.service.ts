import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common'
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

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } })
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
      data: { email, name, password: '', verified: true },
    })
  }
}
