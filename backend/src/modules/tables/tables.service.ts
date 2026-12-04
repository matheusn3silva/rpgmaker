import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma, type TableMember } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE, toBoardDrawing, toBoardToken, tokenMaximums } from './board.mapper'
import { clampResource, isOccupied, nearestFreeCell } from './domain/board-rules'
import { DRAWING_LIMITS, drawingPointsError, normalizePoints } from './domain/drawing-rules'
import { generateInviteCode, normalizeInviteCode } from './domain/invite-code'
import { DEFAULT_RULESET } from './domain/rulesets'
import { TablePolicy } from './domain/table-policy'
import type { CreateDrawingDto, CreateTableDto, PlaceTokenDto, UpdateTableDto, UpdateTokenDto } from './dto/table-input.dto'
import { TableEvents } from './realtime/table-events'

export const TABLE_NOT_FOUND = 'Mesa não encontrada'
export const INVALID_INVITE = 'Convite inválido ou expirado'
const ONLY_MASTER = 'Só o Mestre pode fazer isso'
const TOKEN_NOT_FOUND = 'Peça não encontrada'
const NOT_YOUR_TOKEN = 'Você só controla as suas peças'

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
      include: { table: { include: { _count: { select: { members: true } } } } },
    })
    return memberships.map((m) => ({
      id: m.table.id,
      name: m.table.name,
      ruleset: m.table.ruleset,
      role: m.role,
      memberCount: m.table._count.members,
    }))
  }

  async create(userId: number, dto: CreateTableDto) {
    const table = await this.withUniqueInvite((inviteCode) =>
      this.prisma.gameTable.create({
        data: {
          name: dto.name,
          ruleset: dto.ruleset ?? DEFAULT_RULESET,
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
        members: { orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }], include: { user: { select: { id: true, name: true } } } },
        tokens: { orderBy: { id: 'asc' }, include: TOKEN_INCLUDE },
        drawings: { orderBy: { id: 'asc' } },
      },
    })
    return {
      id: table.id,
      name: table.name,
      ruleset: table.ruleset,
      inviteCode: TablePolicy.canSeeInvite(me.role) ? table.inviteCode : null,
      myRole: me.role,
      members: table.members.map((m) => ({
        userId: m.user.id,
        name: m.user.name,
        role: m.role,
        isMe: m.userId === userId,
      })),
      board: {
        tokens: table.tokens.map(toBoardToken),
        drawings: table.drawings.map(toBoardDrawing),
      },
    }
  }

  async update(userId: number, tableId: number, dto: UpdateTableDto) {
    await this.requireMaster(userId, tableId)
    await this.prisma.gameTable.update({ where: { id: tableId }, data: { name: dto.name, ruleset: dto.ruleset } })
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

  async leave(userId: number, tableId: number) {
    const me = await this.membership(userId, tableId)
    if (!TablePolicy.canLeave(me.role)) {
      throw new BadRequestException('O Mestre não pode sair da mesa. Para encerrá-la, exclua a mesa.')
    }
    await this.removeMemberAndTokens(me)
    await this.events.memberGone(tableId, userId)
  }

  async removeMember(userId: number, tableId: number, memberUserId: number) {
    await this.requireMaster(userId, tableId)
    if (memberUserId === userId) throw new BadRequestException('O Mestre não pode remover a si mesmo')
    const member = await this.prisma.tableMember.findUnique({
      where: { tableId_userId: { tableId, userId: memberUserId } },
    })
    if (!member) throw new NotFoundException('Jogador não encontrado nesta mesa')
    await this.removeMemberAndTokens(member)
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

  // ── Peças ─────────────────────────────────────────────────

  /**
   * Coloca uma peça na casa livre mais perto de (x, y): um personagem do próprio
   * usuário (uma vez por mesa) ou, só o Mestre, uma criatura.
   */
  async placeToken(userId: number, tableId: number, dto: PlaceTokenDto) {
    const me = await this.membership(userId, tableId)
    let data: Prisma.TableTokenUncheckedCreateInput

    if (dto.characterId !== undefined) {
      const owned = await this.prisma.character.count({ where: { id: dto.characterId, userId } })
      if (!owned) throw new NotFoundException('Personagem não encontrado')
      const already = await this.prisma.tableToken.count({ where: { tableId, characterId: dto.characterId } })
      if (already) throw new ConflictException('Esse personagem já está no tabuleiro')
      data = { tableId, ownerId: userId, characterId: dto.characterId, x: 0, y: 0 }
    } else {
      if (!TablePolicy.canAddCreature(me.role)) throw new ForbiddenException('Só o Mestre coloca criaturas')
      data = { tableId, ownerId: userId, name: dto.name, maxHp: dto.maxHp ?? null, x: 0, y: 0 }
    }

    const taken = await this.prisma.tableToken.findMany({ where: { tableId }, select: { x: true, y: true } })
    const cell = nearestFreeCell({ x: dto.x, y: dto.y }, taken)
    const row = await this.withFriendlyTokenErrors(() =>
      this.prisma.tableToken.create({ data: { ...data, ...cell }, include: TOKEN_INCLUDE }),
    )
    const token = toBoardToken(row)
    this.events.tokenAdded(tableId, token, userId)
    return token
  }

  /** Move e/ou muda a Vida/Centelha atuais (Mestre: qualquer peça; Jogador: as suas). */
  async updateToken(userId: number, tableId: number, tokenId: number, dto: UpdateTokenDto) {
    const row = await this.controllableToken(userId, tableId, tokenId)
    if ((dto.x === undefined) !== (dto.y === undefined)) throw new BadRequestException('Informe x e y juntos')

    const data: Prisma.TableTokenUpdateInput = {}
    if (dto.x !== undefined && dto.y !== undefined) {
      const others = await this.prisma.tableToken.findMany({ where: { tableId }, select: { id: true, x: true, y: true } })
      const to = { x: dto.x, y: dto.y }
      if (isOccupied(to, others, row.id)) throw new ConflictException('Essa casa já está ocupada')
      Object.assign(data, to)
    }
    const { maxHp, maxSpark } = tokenMaximums(row)
    if (dto.hp !== undefined) data.hp = clampResource(dto.hp, maxHp)
    if (dto.spark !== undefined) {
      if (maxSpark === null) throw new BadRequestException('Criaturas não têm Centelha')
      data.spark = clampResource(dto.spark, maxSpark)
    }

    const updated = await this.prisma.tableToken.update({ where: { id: row.id }, data, include: TOKEN_INCLUDE })
    const token = toBoardToken(updated)
    this.events.tokenUpdated(tableId, token, userId)
    return token
  }

  /** Tira a peça do tabuleiro (o personagem continua existindo). */
  async removeToken(userId: number, tableId: number, tokenId: number) {
    const row = await this.controllableToken(userId, tableId, tokenId)
    await this.prisma.tableToken.delete({ where: { id: row.id } })
    this.events.tokensRemoved(tableId, [row.id], userId)
  }

  // ── Desenhos ──────────────────────────────────────────────

  async addDrawing(userId: number, tableId: number, dto: CreateDrawingDto) {
    await this.membership(userId, tableId)
    const problem = drawingPointsError(dto)
    if (problem) throw new BadRequestException(problem)
    const count = await this.prisma.tableDrawing.count({ where: { tableId } })
    if (count >= DRAWING_LIMITS.maxPerTable) {
      throw new BadRequestException('O tabuleiro tem desenhos demais. Peça ao Mestre para limpar alguns.')
    }
    const row = await this.prisma.tableDrawing.create({
      data: {
        tableId,
        authorId: userId,
        shape: dto.shape,
        color: dto.color.toLowerCase(),
        width: dto.width,
        points: normalizePoints(dto.points),
      },
    })
    const drawing = toBoardDrawing(row)
    this.events.drawingAdded(tableId, drawing, userId)
    return drawing
  }

  async removeDrawing(userId: number, tableId: number, drawingId: number) {
    const me = await this.membership(userId, tableId)
    const drawing = await this.prisma.tableDrawing.findFirst({ where: { id: drawingId, tableId } })
    if (!drawing) throw new NotFoundException('Desenho não encontrado')
    if (!TablePolicy.canEraseDrawing(me.role, drawing.authorId === userId)) {
      throw new ForbiddenException('Você só pode apagar os seus desenhos')
    }
    await this.prisma.tableDrawing.delete({ where: { id: drawing.id } })
    this.events.drawingRemoved(tableId, drawing.id, userId)
  }

  async clearDrawings(userId: number, tableId: number) {
    const me = await this.membership(userId, tableId)
    if (!TablePolicy.canClearDrawings(me.role)) throw new ForbiddenException(ONLY_MASTER)
    await this.prisma.tableDrawing.deleteMany({ where: { tableId } })
    this.events.drawingsCleared(tableId, userId)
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

  /** A peça existe nesta mesa e o usuário pode controlá-la? */
  private async controllableToken(userId: number, tableId: number, tokenId: number) {
    const me = await this.membership(userId, tableId)
    const row = await this.prisma.tableToken.findFirst({ where: { id: tokenId, tableId }, include: TOKEN_INCLUDE })
    if (!row) throw new NotFoundException(TOKEN_NOT_FOUND)
    if (!TablePolicy.canControlToken(me.role, row.ownerId === userId)) throw new ForbiddenException(NOT_YOUR_TOKEN)
    return row
  }

  /** Quem sai leva as próprias peças (os desenhos ficam). */
  private async removeMemberAndTokens(member: TableMember) {
    const tokens = await this.prisma.tableToken.findMany({
      where: { tableId: member.tableId, ownerId: member.userId },
      select: { id: true },
    })
    await this.prisma.$transaction([
      this.prisma.tableToken.deleteMany({ where: { tableId: member.tableId, ownerId: member.userId } }),
      this.prisma.tableMember.delete({ where: { id: member.id } }),
    ])
    this.events.tokensRemoved(
      member.tableId,
      tokens.map((t) => t.id),
      member.userId,
    )
  }

  /** O mesmo personagem colocado duas vezes ao mesmo tempo: a unique do banco segura. */
  private async withFriendlyTokenErrors<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write()
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Esse personagem já está no tabuleiro')
      }
      throw err
    }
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
