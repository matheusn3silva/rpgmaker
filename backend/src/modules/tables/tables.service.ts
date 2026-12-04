import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma, type TableMember } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { generateInviteCode, normalizeInviteCode } from './domain/invite-code'
import { TablePolicy } from './domain/table-policy'
import type { CreateTableDto, UpdateTableDto } from './dto/table-input.dto'

export const TABLE_NOT_FOUND = 'Mesa não encontrada'
export const INVALID_INVITE = 'Convite inválido ou expirado'
const ONLY_MASTER = 'Só o Mestre pode fazer isso'

/** Personagem como aparece na mesa (o mínimo para o painel de membros e, depois, os tokens). */
const CHARACTER_CARD = {
  select: {
    id: true,
    name: true,
    level: true,
    photoUrl: true,
    class: { select: { name: true, archetype: true } },
    status: { select: { vitality: true, spark: true, embers: true } },
  },
} satisfies Prisma.CharacterDefaultArgs

@Injectable()
export class TablesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Mesas de que o usuário participa (mais recentes primeiro). */
  async listForUser(userId: number) {
    const memberships = await this.prisma.tableMember.findMany({
      where: { userId },
      orderBy: { table: { updatedAt: 'desc' } },
      include: {
        character: CHARACTER_CARD,
        table: { include: { _count: { select: { members: true } } } },
      },
    })
    return memberships.map((m) => ({
      id: m.table.id,
      name: m.table.name,
      description: m.table.description,
      role: m.role,
      memberCount: m.table._count.members,
      character: m.character,
    }))
  }

  async create(userId: number, dto: CreateTableDto) {
    const table = await this.withUniqueInvite((inviteCode) =>
      this.prisma.gameTable.create({
        data: {
          name: dto.name,
          description: dto.description || null,
          inviteCode,
          members: { create: { userId, role: 'MESTRE' } },
        },
      }),
    )
    return this.findOne(userId, table.id)
  }

  /** Detalhe da mesa (só para membros). O código de convite só vai para o Mestre. */
  async findOne(userId: number, tableId: number) {
    const me = await this.membership(userId, tableId)
    const table = await this.prisma.gameTable.findUniqueOrThrow({
      where: { id: tableId },
      include: {
        members: {
          orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
          include: { user: { select: { id: true, name: true } }, character: CHARACTER_CARD },
        },
      },
    })
    return {
      id: table.id,
      name: table.name,
      description: table.description,
      inviteCode: TablePolicy.canSeeInvite(me.role) ? table.inviteCode : null,
      myRole: me.role,
      members: table.members.map((m) => ({
        userId: m.user.id,
        name: m.user.name,
        role: m.role,
        isMe: m.userId === userId,
        character: m.character,
      })),
    }
  }

  async update(userId: number, tableId: number, dto: UpdateTableDto) {
    await this.requireMaster(userId, tableId)
    await this.prisma.gameTable.update({
      where: { id: tableId },
      data: { name: dto.name, description: dto.description || null },
    })
    return this.findOne(userId, tableId)
  }

  async remove(userId: number, tableId: number) {
    await this.requireMaster(userId, tableId)
    await this.prisma.gameTable.delete({ where: { id: tableId } })
  }

  /** Entra pelo código do convite. Se já for membro, só devolve a mesa. */
  async join(userId: number, rawCode: string) {
    const table = await this.prisma.gameTable.findUnique({ where: { inviteCode: normalizeInviteCode(rawCode) } })
    if (!table) throw new NotFoundException(INVALID_INVITE)

    await this.prisma.tableMember.upsert({
      where: { tableId_userId: { tableId: table.id, userId } },
      create: { tableId: table.id, userId, role: 'JOGADOR' },
      update: {},
    })
    return { id: table.id }
  }

  /** O membro escolhe qual dos SEUS personagens leva para a mesa (ou nenhum). */
  async selectCharacter(userId: number, tableId: number, characterId: number | null) {
    const me = await this.membership(userId, tableId)
    if (characterId !== null) {
      const owned = await this.prisma.character.count({ where: { id: characterId, userId } })
      if (!owned) throw new NotFoundException('Personagem não encontrado')
    }
    await this.prisma.tableMember.update({ where: { id: me.id }, data: { characterId } })
    return this.findOne(userId, tableId)
  }

  async leave(userId: number, tableId: number) {
    const me = await this.membership(userId, tableId)
    if (!TablePolicy.canLeave(me.role)) {
      throw new BadRequestException('O Mestre não pode sair da mesa. Para encerrá-la, exclua a mesa.')
    }
    await this.prisma.tableMember.delete({ where: { id: me.id } })
  }

  async removeMember(userId: number, tableId: number, memberUserId: number) {
    await this.requireMaster(userId, tableId)
    if (memberUserId === userId) throw new BadRequestException('O Mestre não pode remover a si mesmo')
    const { count } = await this.prisma.tableMember.deleteMany({ where: { tableId, userId: memberUserId } })
    if (!count) throw new NotFoundException('Jogador não encontrado nesta mesa')
    return this.findOne(userId, tableId)
  }

  /** Troca o código: o link antigo para de funcionar (quem já entrou continua). */
  async regenerateInvite(userId: number, tableId: number) {
    await this.requireMaster(userId, tableId)
    await this.withUniqueInvite((inviteCode) =>
      this.prisma.gameTable.update({ where: { id: tableId }, data: { inviteCode } }),
    )
    return this.findOne(userId, tableId)
  }

  // ── auxiliares ────────────────────────────────────────────

  /** Quem não é membro recebe 404 (não revela que a mesa existe). */
  private async membership(userId: number, tableId: number): Promise<TableMember> {
    const member = await this.prisma.tableMember.findUnique({ where: { tableId_userId: { tableId, userId } } })
    if (!member) throw new NotFoundException(TABLE_NOT_FOUND)
    return member
  }

  private async requireMaster(userId: number, tableId: number) {
    const member = await this.membership(userId, tableId)
    if (!TablePolicy.canManage(member.role)) throw new ForbiddenException(ONLY_MASTER)
    return member
  }

  /** Tenta de novo no caso (raríssimo) de o código sorteado já existir. */
  private async withUniqueInvite<T>(write: (code: string) => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await write(generateInviteCode())
      } catch (err) {
        const duplicate = err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002'
        if (!duplicate || attempt >= 4) throw err
      }
    }
  }
}
