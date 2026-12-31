import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma, type TableMember } from '@prisma/client'
import { ONLY_MASTER, type SceneTarget, TableAccess } from './table-access.service'
import { PrismaService } from '../../prisma/prisma.service'
import { pulseMaximums, TOKEN_INCLUDE, toBoardDrawing, toBoardToken, tokenMaximums } from './board.mapper'
import { clampResource, clampVision, isOccupied, nearestFreeCell, TOKEN_SIZE } from './domain/board-rules'
import { DEAD_TOKEN } from './domain/token-death'
import { nextCopyName } from './domain/token-copy'
import { groupMoveConflict } from './domain/group-move'

/** Peças por cena (um limite de segurança; cópias e criaturas somam). */
export const TOKENS_PER_SCENE = 300
import { DRAWING_LIMITS, drawingPointsError, normalizePoints, trashCutoff } from './domain/drawing-rules'
import { generateInviteCode, normalizeInviteCode } from './domain/invite-code'
import { readQuickRolls } from '../systems/domain/system-policy'
import { readSheetFields } from '../systems/domain/sheet-template'
import { usableSystemId } from '../systems/system-access'
import { ownedWorldId } from '../worlds/world-access'
import { OTHER_WORLD_CHARACTER, OTHER_WORLD_CREATURE, OTHER_WORLD_NPC, WorldPolicy } from '../worlds/domain/world-policy'
import { TablePolicy } from './domain/table-policy'
import { tokenFromCreature } from '../creatures/domain/creature-rules'
import { tokenFromNpc } from '../npcs/domain/npc-rules'
import { clampUses } from '../creatures/domain/creature-sheet'
import type {
  CreateDrawingDto,
  CreateTableDto,
  MoveTokensDto,
  PlaceTokenDto,
  UpdateTableDto,
  UpdateTokenDto,
} from './dto/table-input.dto'
import { TableEvents } from './realtime/table-events'
import { TableScenesService } from './table-scenes.service'
import { TableBattleService } from './table-battle.service'

export { TABLE_NOT_FOUND } from './table-access.service'
export const INVALID_INVITE = 'Convite inválido ou expirado'

export const OTHER_SYSTEM = 'Este personagem é de outro sistema de RPG. A mesa só aceita fichas do sistema dela.'
export const OTHER_SYSTEM_NPC = 'Este NPC é de outro sistema de RPG. A mesa só aceita NPCs do sistema dela.'

@Injectable()
export class TablesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly events: TableEvents,
    private readonly access: TableAccess,
    private readonly scenes: TableScenesService,
    private readonly battle: TableBattleService,
  ) {}

  /** Mesas de que o usuário participa (mais recentes primeiro). */
  async listForUser(userId: number) {
    const memberships = await this.prisma.tableMember.findMany({
      where: { userId },
      orderBy: { table: { updatedAt: 'desc' } },
      include: {
        table: {
          include: { _count: { select: { members: true } }, system: { select: { id: true, name: true } }, world: { select: { id: true, name: true } } },
        },
      },
    })
    return memberships.map((m) => ({
      id: m.table.id,
      name: m.table.name,
      system: m.table.system,
      world: m.table.world,
      role: m.role,
      memberCount: m.table._count.members,
    }))
  }

  async create(userId: number, dto: CreateTableDto) {
    const systemId = await this.usableSystemId(userId, dto.systemId)
    const worldId = (await ownedWorldId(this.prisma, userId, dto.worldId)) ?? null
    const table = await this.withUniqueInvite((inviteCode) =>
      this.prisma.gameTable.create({
        data: {
          name: dto.name,
          systemId,
          worldId,
          inviteCode,
          members: { create: { userId, role: 'MESTRE' } },
        },
      }),
    )
    await this.access.activeSceneId(table.id) // cria a "Cena 1"
    return this.findOne(userId, table.id)
  }

  /** Detalhe da mesa (só para membros), com o tabuleiro. O convite só vai para o Mestre. */
  async findOne(userId: number, tableId: number) {
    const me = await this.membership(userId, tableId)
    const table = await this.prisma.gameTable.findUniqueOrThrow({
      where: { id: tableId },
      include: {
        members: { orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }], include: { user: { select: { id: true, name: true } } } },
        system: true,
        world: { select: { id: true, name: true } },
      },
    })
    const isMaster = me.role === 'MESTRE'
    // Cada jogador vê a cena dele; o Mestre abre na principal (as outras ele abre pelo painel Cenas)
    const sceneId = await this.access.sceneOf(me)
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
        /** Ficha de NPC do sistema (no RPG Maker, vazia: os NPCs usam a ficha do PDF). */
        npcFields: readSheetFields(table.system.npcFields),
      },
      /** Mundo da mesa (todos na mesa leem o livro dele). */
      world: table.world,
      inviteCode: TablePolicy.canSeeInvite(me.role) ? table.inviteCode : null,
      myRole: me.role,
      members: table.members.map((m) => ({
        userId: m.user.id,
        name: m.user.name,
        role: m.role,
        isMe: m.userId === userId,
      })),
      /** Tabuleiro da cena de quem pediu (jogador: a dele; Mestre: a principal). */
      board: await this.scenes.board(sceneId, { userId, isMaster }),
      /** Cenas da mesa (só o Mestre: os nomes podem estragar surpresas). */
      scenes: isMaster ? await this.scenes.summaries(tableId) : [],
    }
  }

  async update(userId: number, tableId: number, dto: UpdateTableDto) {
    await this.requireMaster(userId, tableId)
    const current = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { systemId: true, worldId: true } })
    let systemId: number | undefined
    if (dto.systemId !== undefined) {
      // Manter o sistema atual é sempre permitido (mesmo que ele tenha virado privado)
      systemId = dto.systemId === current.systemId ? undefined : await this.usableSystemId(userId, dto.systemId)
    }
    const worldId = await ownedWorldId(this.prisma, userId, dto.worldId, current.worldId)
    await this.prisma.gameTable.update({ where: { id: tableId }, data: { name: dto.name, systemId, worldId } })
    this.events.changed(tableId)
    return this.findOne(userId, tableId)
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
   * usuário (uma vez por mesa) ou, só o Mestre, uma criatura ou um NPC dele.
   */
  async placeToken(userId: number, tableId: number, dto: PlaceTokenDto) {
    const me = await this.membership(userId, tableId)
    const scene = await this.access.sceneFor(me, dto.sceneId)
    let data: Prisma.TableTokenUncheckedCreateInput

    if (dto.characterId !== undefined) {
      const character = await this.prisma.character.findFirst({ where: { id: dto.characterId, userId }, select: { systemId: true, worldId: true } })
      if (!character) throw new NotFoundException('Personagem não encontrado')
      // Fichas são separadas por sistema (a mesa só aceita as do sistema dela) e por mundo
      const table = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { systemId: true, worldId: true } })
      if (character.systemId !== table.systemId) throw new BadRequestException(OTHER_SYSTEM)
      if (!WorldPolicy.fitsTable(table.worldId, character.worldId)) throw new BadRequestException(OTHER_WORLD_CHARACTER)
      // O personagem "de verdade" fica uma vez por mesa (as cópias de clonagem não contam)
      const already = await this.prisma.tableToken.findFirst({
        where: { tableId, characterId: dto.characterId, clone: false },
        select: { id: true, sceneId: true, size: true },
      })
      if (already?.sceneId === scene.id) throw new ConflictException('Esse personagem já está no tabuleiro')
      // Ficou numa cena antiga: vem para esta (um personagem fica em uma cena só)
      if (already) return this.bringToken(userId, tableId, already, scene, dto)
      data = { tableId, sceneId: scene.id, ownerId: userId, characterId: dto.characterId, x: 0, y: 0 }
    } else {
      if (!TablePolicy.canAddCreature(me.role)) throw new ForbiddenException('Só o Mestre coloca criaturas e NPCs')
      if (dto.npcId !== undefined) {
        // Só os NPCs do próprio Mestre (o de outra pessoa nem "existe" para quem pede)
        const npc = await this.prisma.npc.findFirst({ where: { id: dto.npcId, ownerId: userId } })
        if (!npc) throw new NotFoundException('NPC não encontrado')
        const table = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { systemId: true, worldId: true } })
        if (npc.systemId !== table.systemId) throw new BadRequestException(OTHER_SYSTEM_NPC)
        if (!WorldPolicy.fitsTable(table.worldId, npc.worldId)) throw new BadRequestException(OTHER_WORLD_NPC)
        data = { tableId, sceneId: scene.id, ownerId: userId, ...tokenFromNpc(npc, dto), x: 0, y: 0 }
      } else if (dto.creatureId !== undefined) {
        // Só do próprio bestiário (o de outra pessoa nem "existe" para quem pede)
        const creature = await this.prisma.creature.findFirst({ where: { id: dto.creatureId, ownerId: userId } })
        if (!creature) throw new NotFoundException('Criatura não encontrada no seu bestiário')
        const table = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { worldId: true } })
        if (!WorldPolicy.fitsTable(table.worldId, creature.worldId)) throw new BadRequestException(OTHER_WORLD_CREATURE)
        data = { tableId, sceneId: scene.id, ownerId: userId, ...tokenFromCreature(creature, dto), x: 0, y: 0 }
      } else {
        data = { tableId, sceneId: scene.id, ownerId: userId, name: dto.name, maxHp: dto.maxHp ?? null, x: 0, y: 0 }
      }
    }

    const taken = await this.prisma.tableToken.findMany({ where: { sceneId: scene.id }, select: { x: true, y: true, size: true } })
    const size = dto.size ?? TOKEN_SIZE.initial
    const cell = nearestFreeCell({ x: dto.x, y: dto.y }, taken, size)
    const row = await this.prisma.tableToken.create({ data: { ...data, ...cell, size }, include: TOKEN_INCLUDE })
    const token = toBoardToken(row)
    this.events.tokenAdded(tableId, token, userId, scene.audience)
    return token
  }

  /** Traz para `scene` a peça de um personagem que tinha ficado em outra cena. */
  private async bringToken(
    userId: number,
    tableId: number,
    moving: { id: number; size: number },
    scene: SceneTarget,
    to: { x: number; y: number },
  ) {
    const taken = await this.prisma.tableToken.findMany({ where: { sceneId: scene.id }, select: { x: true, y: true, size: true } })
    const cell = nearestFreeCell(to, taken, moving.size)
    const row = await this.prisma.tableToken.update({ where: { id: moving.id }, data: { sceneId: scene.id, ...cell }, include: TOKEN_INCLUDE })
    const token = toBoardToken(row)
    this.events.tokensRemoved(tableId, [token.id], userId)
    this.events.tokenAdded(tableId, token, userId, scene.audience)
    return token
  }

  /** Move, muda o tamanho e/ou a Vida/Centelha atuais (Mestre: qualquer peça; Jogador: as suas). A visão, só o Mestre. */
  async updateToken(userId: number, tableId: number, tokenId: number, dto: UpdateTokenDto) {
    const row = await this.controllableToken(userId, tableId, tokenId)
    if (dto.vision !== undefined && !TablePolicy.canManage((await this.membership(userId, tableId)).role)) {
      throw new ForbiddenException('Só o Mestre define a visão das peças')
    }
    if ((dto.x === undefined) !== (dto.y === undefined)) throw new BadRequestException('Informe x e y juntos')
    const changesResources = [dto.hp, dto.spark, dto.embers, dto.shield].some((v) => v !== undefined)
    if (row.dead && changesResources) throw new BadRequestException(DEAD_TOKEN)

    const data: Prisma.TableTokenUpdateInput = {}
    if (dto.x !== undefined || dto.size !== undefined) {
      // Mover ou crescer: a área inteira da peça precisa estar livre
      const area = { x: dto.x ?? row.x, y: dto.y ?? row.y, size: dto.size ?? row.size }
      const others = await this.prisma.tableToken.findMany({ where: { sceneId: row.sceneId }, select: { id: true, x: true, y: true, size: true } })
      if (isOccupied(area, others, row.id)) {
        throw new ConflictException(dto.x !== undefined ? 'Essa casa já está ocupada' : 'Não cabe aqui: outra peça está no caminho')
      }
      Object.assign(data, area)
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
    if (dto.shield !== undefined) data.shield = dto.shield
    if (dto.vision !== undefined) data.vision = clampVision(dto.vision)
    if (dto.pulsesUsed !== undefined || dto.emberPulsesUsed !== undefined) {
      const max = pulseMaximums(row)
      if (!max.pulses) throw new BadRequestException('Só criaturas do bestiário e NPCs Importantes têm Pulso')
      if (dto.pulsesUsed !== undefined) data.pulsesUsed = clampUses(dto.pulsesUsed, max.pulses)
      if (dto.emberPulsesUsed !== undefined) data.emberPulsesUsed = clampUses(dto.emberPulsesUsed, max.emberPulses)
    }

    const updated = await this.prisma.tableToken.update({ where: { id: row.id }, data, include: TOKEN_INCLUDE })
    const token = toBoardToken(updated)
    this.events.tokenUpdated(tableId, token, userId, await this.access.audienceOf(tableId, row.sceneId))
    return token
  }

  /**
   * Move várias peças juntas (seleção múltipla). Confere a posição final de todas de uma
   * vez (`domain/group-move.ts`) e salva tudo numa transação: ou todas andam, ou nenhuma.
   */
  async moveTokens(userId: number, tableId: number, dto: MoveTokensDto) {
    const ids = dto.moves.map((m) => m.id)
    if (new Set(ids).size !== ids.length) throw new BadRequestException('A mesma peça apareceu duas vezes')
    const { sceneId } = await this.access.controllableTokens(userId, tableId, ids)
    const sceneTokens = await this.prisma.tableToken.findMany({ where: { sceneId }, select: { id: true, x: true, y: true, size: true } })
    const conflict = groupMoveConflict(dto.moves, sceneTokens)
    if (conflict) throw new ConflictException(conflict)
    const updated = await this.prisma.$transaction(
      dto.moves.map((m) => this.prisma.tableToken.update({ where: { id: m.id }, data: { x: m.x, y: m.y }, include: TOKEN_INCLUDE })),
    )
    const tokens = updated.map(toBoardToken)
    const audience = await this.access.audienceOf(tableId, sceneId)
    for (const token of tokens) this.events.tokenUpdated(tableId, token, userId, audience)
    return tokens
  }

  /**
   * Cópia da peça ao lado dela (duplicar criatura, clonagem de personagem), com tudo o que a
   * original tem agora (`domain/token-copy.ts`). Quem controla a original pode copiar.
   */
  async copyToken(userId: number, tableId: number, tokenId: number) {
    const row = await this.controllableToken(userId, tableId, tokenId)
    const sceneTokens = await this.prisma.tableToken.findMany({
      where: { sceneId: row.sceneId },
      select: { x: true, y: true, size: true, name: true, clone: true, character: { select: { name: true } } },
    })
    if (sceneTokens.length >= TOKENS_PER_SCENE) throw new BadRequestException(`Cada cena pode ter até ${TOKENS_PER_SCENE} peças`)
    const names = sceneTokens.map((t) => (t.clone || !t.character ? (t.name ?? '') : t.character.name))
    const cell = nearestFreeCell({ x: row.x + row.size, y: row.y }, sceneTokens, row.size)
    const copy = await this.prisma.tableToken.create({
      data: {
        tableId,
        sceneId: row.sceneId,
        ownerId: row.ownerId,
        characterId: row.characterId,
        clone: row.characterId !== null,
        creatureId: row.creatureId,
        npcId: row.npcId,
        name: nextCopyName(toBoardToken(row).name, names),
        maxHp: row.maxHp,
        hp: row.hp,
        spark: row.spark,
        embers: row.embers,
        shield: row.shield,
        effects: row.effects as Prisma.InputJsonValue,
        size: row.size,
        vision: row.vision,
        pulsesUsed: row.pulsesUsed,
        emberPulsesUsed: row.emberPulsesUsed,
        ...cell,
      },
      include: TOKEN_INCLUDE,
    })
    const token = toBoardToken(copy)
    this.events.tokenAdded(tableId, token, userId, await this.access.audienceOf(tableId, row.sceneId))
    return token
  }

  /** Tira a peça do tabuleiro (o personagem continua existindo). */
  async removeToken(userId: number, tableId: number, tokenId: number) {
    const row = await this.controllableToken(userId, tableId, tokenId)
    await this.prisma.tableToken.delete({ where: { id: row.id } })
    this.events.tokensRemoved(tableId, [row.id], userId)
    // Se estava na batalha, sai da fila (e a vez passa adiante, se era dela)
    await this.battle.tokensGone(userId, tableId, row.sceneId)
  }

  // ── Desenhos ──────────────────────────────────────────────

  async addDrawing(userId: number, tableId: number, dto: CreateDrawingDto) {
    const me = await this.membership(userId, tableId)
    const scene = await this.access.sceneFor(me, dto.sceneId)
    const problem = drawingPointsError(dto)
    if (problem) throw new BadRequestException(problem)
    const count = await this.prisma.tableDrawing.count({ where: { tableId, removedAt: null } })
    if (count >= DRAWING_LIMITS.maxPerTable) {
      throw new BadRequestException('O tabuleiro tem desenhos demais. Peça ao Mestre para limpar alguns.')
    }
    const row = await this.prisma.tableDrawing.create({
      data: {
        tableId,
        sceneId: scene.id,
        authorId: userId,
        shape: dto.shape,
        color: dto.color.toLowerCase(),
        width: dto.width,
        points: normalizePoints(dto.points),
      },
    })
    const drawing = toBoardDrawing(row)
    this.events.drawingAdded(tableId, drawing, userId, scene.audience)
    return drawing
  }

  /** Apaga um desenho: ele vai para a lixeira por um tempo (o Ctrl+Z devolve). */
  async removeDrawing(userId: number, tableId: number, drawingId: number) {
    const drawing = await this.erasableDrawing(userId, tableId, drawingId, false)
    await this.prisma.tableDrawing.update({ where: { id: drawing.id }, data: { removedAt: new Date(), cleared: false } })
    this.events.drawingRemoved(tableId, drawing.id, userId)
    await this.emptyTrash(tableId)
  }

  /** Ctrl+Z de um desenho apagado: volta igual (mesmo autor e pontos), se ainda estiver na lixeira. */
  async restoreDrawing(userId: number, tableId: number, drawingId: number) {
    const drawing = await this.erasableDrawing(userId, tableId, drawingId, true)
    const row = await this.prisma.tableDrawing.update({ where: { id: drawing.id }, data: { removedAt: null, cleared: false } })
    const restored = toBoardDrawing(row)
    this.events.drawingAdded(tableId, restored, userId, await this.access.audienceOf(tableId, row.sceneId))
    return restored
  }

  /**
   * Desenho que a pessoa pode apagar (ou devolver, com `trashed`): o autor ou o Mestre.
   * Desenho de uma cena em preparo: o jogador nem o vê (404).
   */
  private async erasableDrawing(userId: number, tableId: number, drawingId: number, trashed: boolean) {
    const me = await this.membership(userId, tableId)
    const drawing = await this.prisma.tableDrawing.findFirst({
      where: { id: drawingId, tableId, removedAt: trashed ? { not: null } : null, ...(trashed && { cleared: false }) },
    })
    if (!drawing || !(await this.access.seesScene(me, drawing.sceneId))) {
      throw new NotFoundException(trashed ? 'Esse desenho não pode mais voltar' : 'Desenho não encontrado')
    }
    if (!TablePolicy.canEraseDrawing(me.role, drawing.authorId === userId)) {
      throw new ForbiddenException(trashed ? 'Você só pode desfazer os seus desenhos' : 'Você só pode apagar os seus desenhos')
    }
    return drawing
  }

  /** (Mestre) Apaga os desenhos de uma cena (padrão: a ativa). */
  async clearDrawings(userId: number, tableId: number, sceneId?: number) {
    const me = await this.membership(userId, tableId)
    if (!TablePolicy.canClearDrawings(me.role)) throw new ForbiddenException(ONLY_MASTER)
    const scene = await this.access.sceneFor(me, sceneId)
    // Só a última limpeza de cada cena pode voltar: a anterior sai de vez
    await this.prisma.$transaction([
      this.prisma.tableDrawing.deleteMany({ where: { sceneId: scene.id, cleared: true } }),
      this.prisma.tableDrawing.updateMany({ where: { sceneId: scene.id, removedAt: null }, data: { removedAt: new Date(), cleared: true } }),
    ])
    this.events.drawingsCleared(tableId, scene.id, userId, scene.audience)
    await this.emptyTrash(tableId)
  }

  /** (Mestre) Ctrl+Z do "Limpar desenhos": devolve os desenhos da última limpeza da cena. */
  async restoreClearedDrawings(userId: number, tableId: number, sceneId?: number) {
    const me = await this.membership(userId, tableId)
    if (!TablePolicy.canClearDrawings(me.role)) throw new ForbiddenException(ONLY_MASTER)
    const scene = await this.access.sceneFor(me, sceneId)
    const { count } = await this.prisma.tableDrawing.updateMany({
      where: { sceneId: scene.id, cleared: true, removedAt: { not: null } },
      data: { removedAt: null, cleared: false },
    })
    if (!count) throw new NotFoundException('Não há desenhos para devolver')
    const rows = await this.prisma.tableDrawing.findMany({ where: { sceneId: scene.id, removedAt: null }, orderBy: { id: 'asc' } })
    const drawings = rows.map(toBoardDrawing)
    this.events.drawingsRestored(tableId, scene.id, drawings, userId, scene.audience)
    return drawings
  }

  /** Esvazia a lixeira: desenhos apagados há mais tempo que o limite somem de vez. */
  private async emptyTrash(tableId: number) {
    await this.prisma.tableDrawing.deleteMany({ where: { tableId, removedAt: { lt: trashCutoff(new Date()) } } })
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
