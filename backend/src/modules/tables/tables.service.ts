import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma, type TableMember } from '@prisma/client'
import { ONLY_MASTER, TableAccess } from './table-access.service'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE, toBoardDrawing, toBoardScene, toBoardToken, tokenForViewer, tokenMaximums } from './board.mapper'
import { normalizePlacement } from './domain/background-rules'
import { clampResource, isOccupied, nearestFreeCell } from './domain/board-rules'
import { DRAWING_LIMITS, drawingPointsError, normalizePoints } from './domain/drawing-rules'
import { generateInviteCode, normalizeInviteCode } from './domain/invite-code'
import { readQuickRolls } from '../systems/domain/system-policy'
import { usableSystemId } from '../systems/system-access'
import { TablePolicy } from './domain/table-policy'
import { tokenFromCreature } from '../creatures/domain/creature-rules'
import { clampUses } from '../creatures/domain/creature-sheet'
import type {
  CreateDrawingDto,
  CreateTableDto,
  PlaceTokenDto,
  UpdateBackgroundDto,
  UpdateTableDto,
  UpdateTokenDto,
} from './dto/table-input.dto'
import { TableEvents } from './realtime/table-events'
import { StorageService, type UploadedImage } from '../storage/storage.service'

export { TABLE_NOT_FOUND } from './table-access.service'
export const INVALID_INVITE = 'Convite inválido ou expirado'

export const OTHER_SYSTEM = 'Este personagem é de outro sistema de RPG. A mesa só aceita fichas do sistema dela.'

@Injectable()
export class TablesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: TableEvents,
    private readonly access: TableAccess,
    private readonly storage: StorageService,
  ) {}

  /** Mesas de que o usuário participa (mais recentes primeiro). */
  async listForUser(userId: number) {
    const memberships = await this.prisma.tableMember.findMany({
      where: { userId },
      orderBy: { table: { updatedAt: 'desc' } },
      include: { table: { include: { _count: { select: { members: true } }, system: { select: { id: true, name: true } } } } },
    })
    return memberships.map((m) => ({
      id: m.table.id,
      name: m.table.name,
      system: m.table.system,
      role: m.role,
      memberCount: m.table._count.members,
    }))
  }

  async create(userId: number, dto: CreateTableDto) {
    const systemId = await this.usableSystemId(userId, dto.systemId)
    const table = await this.withUniqueInvite((inviteCode) =>
      this.prisma.gameTable.create({
        data: {
          name: dto.name,
          systemId,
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
        system: true,
      },
    })
    return {
      id: table.id,
      name: table.name,
      /** Sistema de RPG: regra de teste e rolagens rápidas valem para todos na mesa. */
      system: {
        id: table.system.id,
        key: table.system.key,
        name: table.system.name,
        testRule: table.system.testRule,
        quickRolls: readQuickRolls(table.system.quickRolls),
      },
      inviteCode: TablePolicy.canSeeInvite(me.role) ? table.inviteCode : null,
      myRole: me.role,
      members: table.members.map((m) => ({
        userId: m.user.id,
        name: m.user.name,
        role: m.role,
        isMe: m.userId === userId,
      })),
      board: {
        tokens: table.tokens.map((t) => tokenForViewer(toBoardToken(t), { userId, isMaster: me.role === 'MESTRE' })),
        drawings: table.drawings.map(toBoardDrawing),
        ...toBoardScene(table),
      },
    }
  }

  async update(userId: number, tableId: number, dto: UpdateTableDto) {
    await this.requireMaster(userId, tableId)
    let systemId: number | undefined
    if (dto.systemId !== undefined) {
      const current = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { systemId: true } })
      // Manter o sistema atual é sempre permitido (mesmo que ele tenha virado privado)
      systemId = dto.systemId === current.systemId ? undefined : await this.usableSystemId(userId, dto.systemId)
    }
    await this.prisma.gameTable.update({ where: { id: tableId }, data: { name: dto.name, systemId } })
    this.events.changed(tableId)
    return this.findOne(userId, tableId)
  }

  // ── Mapa de fundo (Mestre) ───────────────────────────────

  /** Envia (ou troca) o mapa. A posição e o tamanho continuam os mesmos: trocar por outra versão do mapa não desalinha. */
  async uploadBackground(userId: number, tableId: number, file: UploadedImage) {
    await this.requireMaster(userId, tableId)
    const url = await this.storage.uploadTableBackground(tableId, file)
    return this.saveScene(userId, tableId, { backgroundUrl: url })
  }

  /** Move/redimensiona o mapa e/ou mostra/esconde a grade. */
  async updateBackground(userId: number, tableId: number, dto: UpdateBackgroundDto) {
    await this.requireMaster(userId, tableId)
    const current = await this.prisma.gameTable.findUniqueOrThrow({
      where: { id: tableId },
      select: { backgroundX: true, backgroundY: true, backgroundWidth: true },
    })
    const placement = normalizePlacement(
      { x: current.backgroundX, y: current.backgroundY, width: current.backgroundWidth },
      dto,
    )
    return this.saveScene(userId, tableId, {
      backgroundX: placement.x,
      backgroundY: placement.y,
      backgroundWidth: placement.width,
      showGrid: dto.showGrid,
    })
  }

  /** Tira o mapa (a grade volta a aparecer, para a mesa não ficar sem referência). */
  async removeBackground(userId: number, tableId: number) {
    await this.requireMaster(userId, tableId)
    await this.saveScene(userId, tableId, { backgroundUrl: null, showGrid: true })
  }

  private async saveScene(userId: number, tableId: number, data: Prisma.GameTableUpdateInput) {
    const row = await this.prisma.gameTable.update({
      where: { id: tableId },
      data,
      select: { backgroundUrl: true, backgroundX: true, backgroundY: true, backgroundWidth: true, showGrid: true },
    })
    const scene = toBoardScene(row)
    this.events.sceneChanged(tableId, scene, userId)
    return scene
  }

  async remove(userId: number, tableId: number) {
    await this.requireMaster(userId, tableId)
    await this.prisma.gameTable.delete({ where: { id: tableId } })
    this.events.deleted(tableId)
  }

  /** Sistema que o usuário pode pôr numa mesa; sem id, o oficial. */
  private usableSystemId(userId: number, systemId?: number): Promise<number> {
    return usableSystemId(this.prisma, userId, systemId)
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
      const character = await this.prisma.character.findFirst({ where: { id: dto.characterId, userId }, select: { systemId: true } })
      if (!character) throw new NotFoundException('Personagem não encontrado')
      // Fichas são separadas por sistema: a mesa só aceita as do sistema dela
      const table = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { systemId: true } })
      if (character.systemId !== table.systemId) throw new BadRequestException(OTHER_SYSTEM)
      const already = await this.prisma.tableToken.count({ where: { tableId, characterId: dto.characterId } })
      if (already) throw new ConflictException('Esse personagem já está no tabuleiro')
      data = { tableId, ownerId: userId, characterId: dto.characterId, x: 0, y: 0 }
    } else {
      if (!TablePolicy.canAddCreature(me.role)) throw new ForbiddenException('Só o Mestre coloca criaturas')
      if (dto.creatureId !== undefined) {
        // Só do próprio bestiário (o de outra pessoa nem "existe" para quem pede)
        const creature = await this.prisma.creature.findFirst({ where: { id: dto.creatureId, ownerId: userId } })
        if (!creature) throw new NotFoundException('Criatura não encontrada no seu bestiário')
        data = { tableId, ownerId: userId, ...tokenFromCreature(creature, dto), x: 0, y: 0 }
      } else {
        data = { tableId, ownerId: userId, name: dto.name, maxHp: dto.maxHp ?? null, x: 0, y: 0 }
      }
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
    const { maxHp, maxSpark, maxEmbers } = tokenMaximums(row)
    if (dto.hp !== undefined) data.hp = clampResource(dto.hp, maxHp)
    if (dto.spark !== undefined) {
      if (maxSpark === null) throw new BadRequestException('Criaturas não têm Centelha')
      data.spark = clampResource(dto.spark, maxSpark)
    }
    if (dto.embers !== undefined) {
      if (maxEmbers === null) throw new BadRequestException('Criaturas não têm Brasa')
      data.embers = clampResource(dto.embers, maxEmbers)
    }
    if (dto.pulsesUsed !== undefined || dto.emberPulsesUsed !== undefined) {
      if (!row.creature) throw new BadRequestException('Só criaturas do bestiário têm Pulso')
      if (dto.pulsesUsed !== undefined) data.pulsesUsed = clampUses(dto.pulsesUsed, row.creature.pulses)
      if (dto.emberPulsesUsed !== undefined) data.emberPulsesUsed = clampUses(dto.emberPulsesUsed, row.creature.emberPulses)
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

  private membership(userId: number, tableId: number) {
    return this.access.membership(userId, tableId)
  }

  private requireMaster(userId: number, tableId: number) {
    return this.access.requireMaster(userId, tableId)
  }

  private controllableToken(userId: number, tableId: number, tokenId: number) {
    return this.access.controllableToken(userId, tableId, tokenId)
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
