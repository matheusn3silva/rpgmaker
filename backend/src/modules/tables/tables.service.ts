import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma, type TableMember } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { firstFreeCell, isInsideGrid, isOccupied, relocateOutside } from './domain/board-rules'
import { generateInviteCode, normalizeInviteCode } from './domain/invite-code'
import { TablePolicy } from './domain/table-policy'
import type { CreateTableDto, MoveTokenDto, UpdateTableDto } from './dto/table-input.dto'
import { TableEvents } from './realtime/table-events'

export const TABLE_NOT_FOUND = 'Mesa não encontrada'
export const INVALID_INVITE = 'Convite inválido ou expirado'
const ONLY_MASTER = 'Só o Mestre pode fazer isso'

/** Personagem como aparece na mesa (painel de membros e tokens). */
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

type Tx = Prisma.TransactionClient

@Injectable()
export class TablesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: TableEvents,
  ) {}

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

  /** Detalhe da mesa (só para membros), com o tabuleiro. O convite só vai para o Mestre. */
  async findOne(userId: number, tableId: number) {
    const me = await this.membership(userId, tableId)
    const table = await this.prisma.gameTable.findUniqueOrThrow({
      where: { id: tableId },
      include: {
        members: {
          orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
          include: { user: { select: { id: true, name: true } }, character: CHARACTER_CARD },
        },
        tokens: {
          orderBy: { id: 'asc' },
          include: { character: { select: { ...CHARACTER_CARD.select, userId: true } } },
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
      board: {
        cols: table.gridCols,
        rows: table.gridRows,
        tokens: table.tokens.map(({ character: { userId: ownerId, ...character }, ...t }) => ({
          id: t.id,
          x: t.x,
          y: t.y,
          ownerId,
          canMove: TablePolicy.canMoveToken(me.role, ownerId === userId),
          character,
        })),
      },
    }
  }

  async update(userId: number, tableId: number, dto: UpdateTableDto) {
    await this.requireMaster(userId, tableId)
    await this.prisma.$transaction(async (tx) => {
      const table = await tx.gameTable.update({
        where: { id: tableId },
        data: {
          name: dto.name,
          description: dto.description || null,
          gridCols: dto.gridCols,
          gridRows: dto.gridRows,
        },
      })
      // Grade menor: as peças que ficaram de fora voltam para dentro.
      const tokens = await tx.tableToken.findMany({ where: { tableId }, select: { id: true, x: true, y: true } })
      for (const move of relocateOutside(tokens, table.gridCols, table.gridRows)) {
        await tx.tableToken.update({ where: { id: move.id }, data: { x: move.x, y: move.y } })
      }
    })
    this.events.changed(tableId)
    return this.findOne(userId, tableId)
  }

  async remove(userId: number, tableId: number) {
    await this.requireMaster(userId, tableId)
    await this.prisma.gameTable.delete({ where: { id: tableId } })
    this.events.deleted(tableId)
  }

  /** Entra pelo código do convite. Se já for membro, só devolve a mesa. */
  async join(userId: number, rawCode: string) {
    const table = await this.prisma.gameTable.findUnique({ where: { inviteCode: normalizeInviteCode(rawCode) } })
    if (!table) throw new NotFoundException(INVALID_INVITE)

    const existing = await this.prisma.tableMember.findUnique({
      where: { tableId_userId: { tableId: table.id, userId } },
      select: { id: true },
    })
    if (!existing) {
      await this.prisma.tableMember.create({ data: { tableId: table.id, userId, role: 'JOGADOR' } })
      this.events.changed(table.id)
    }
    return { id: table.id }
  }

  /**
   * O membro escolhe qual dos SEUS personagens leva para a mesa (ou nenhum).
   * A peça do personagem anterior sai do tabuleiro; a do novo entra na primeira casa livre.
   */
  async selectCharacter(userId: number, tableId: number, characterId: number | null) {
    const me = await this.membership(userId, tableId)
    if (characterId !== null) {
      const owned = await this.prisma.character.count({ where: { id: characterId, userId } })
      if (!owned) throw new NotFoundException('Personagem não encontrado')
    }
    await this.prisma.$transaction(async (tx) => {
      if (me.characterId && me.characterId !== characterId) {
        await this.removeToken(tx, tableId, me.characterId)
      }
      await tx.tableMember.update({ where: { id: me.id }, data: { characterId } })
      if (characterId !== null) await this.placeToken(tx, tableId, characterId)
    })
    this.events.changed(tableId)
    return this.findOne(userId, tableId)
  }

  /** Move uma peça (Mestre: qualquer uma; Jogador: só a do próprio personagem). */
  async moveToken(userId: number, tableId: number, tokenId: number, to: MoveTokenDto) {
    const me = await this.membership(userId, tableId)
    const token = await this.prisma.tableToken.findFirst({
      where: { id: tokenId, tableId },
      include: { character: { select: { userId: true } }, table: { select: { gridCols: true, gridRows: true } } },
    })
    if (!token) throw new NotFoundException('Peça não encontrada')
    if (!TablePolicy.canMoveToken(me.role, token.character.userId === userId)) {
      throw new ForbiddenException('Você só pode mover a peça do seu personagem')
    }
    if (!isInsideGrid(to, token.table.gridCols, token.table.gridRows)) {
      throw new BadRequestException('Essa casa está fora do tabuleiro')
    }
    const others = await this.prisma.tableToken.findMany({ where: { tableId }, select: { id: true, x: true, y: true } })
    if (isOccupied(to, others, token.id)) throw new ConflictException('Essa casa já está ocupada')

    const moved = await this.prisma.tableToken.update({
      where: { id: token.id },
      data: { x: to.x, y: to.y },
      select: { id: true, x: true, y: true },
    })
    this.events.tokenMoved(tableId, moved, userId)
    return moved
  }

  async leave(userId: number, tableId: number) {
    const me = await this.membership(userId, tableId)
    if (!TablePolicy.canLeave(me.role)) {
      throw new BadRequestException('O Mestre não pode sair da mesa. Para encerrá-la, exclua a mesa.')
    }
    await this.prisma.$transaction(async (tx) => {
      if (me.characterId) await this.removeToken(tx, tableId, me.characterId)
      await tx.tableMember.delete({ where: { id: me.id } })
    })
    await this.events.memberGone(tableId, userId)
  }

  async removeMember(userId: number, tableId: number, memberUserId: number) {
    await this.requireMaster(userId, tableId)
    if (memberUserId === userId) throw new BadRequestException('O Mestre não pode remover a si mesmo')
    const member = await this.prisma.tableMember.findUnique({
      where: { tableId_userId: { tableId, userId: memberUserId } },
    })
    if (!member) throw new NotFoundException('Jogador não encontrado nesta mesa')
    await this.prisma.$transaction(async (tx) => {
      if (member.characterId) await this.removeToken(tx, tableId, member.characterId)
      await tx.tableMember.delete({ where: { id: member.id } })
    })
    await this.events.memberGone(tableId, memberUserId)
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

  /** Coloca a peça do personagem na primeira casa livre (se ainda não estiver no tabuleiro). */
  private async placeToken(tx: Tx, tableId: number, characterId: number) {
    const exists = await tx.tableToken.findUnique({ where: { tableId_characterId: { tableId, characterId } } })
    if (exists) return
    const table = await tx.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { gridCols: true, gridRows: true } })
    const taken = await tx.tableToken.findMany({ where: { tableId }, select: { x: true, y: true } })
    const cell = firstFreeCell(taken, table.gridCols, table.gridRows) ?? { x: 0, y: 0 }
    await tx.tableToken.create({ data: { tableId, characterId, ...cell } })
  }

  private async removeToken(tx: Tx, tableId: number, characterId: number) {
    await tx.tableToken.deleteMany({ where: { tableId, characterId } })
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
