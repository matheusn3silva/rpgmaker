import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { randomBytes } from 'node:crypto'
import { PrismaService } from '../../prisma/prisma.service'
import { StorageService, type UploadedImage } from '../storage/storage.service'
import { type BoardViewer, TOKEN_INCLUDE, toBoardDrawing, toBoardScene, toBoardToken, tokenForViewer } from './board.mapper'
import { boardCombat } from './combat.mapper'
import { normalizePlacement } from './domain/background-rules'
import { mergeExplored, readExplored } from './domain/explored'
import {
  audienceHasPlayers,
  nextSceneName,
  placeOf,
  playersIn,
  pushFogShape,
  readFog,
  SCENE_LIMITS,
  sceneDeleteError,
  storedPlace,
  type FogShape,
} from './domain/scene-rules'
import { TablePolicy } from './domain/table-policy'
import { addWalls, readWalls, removeWall, type Wall, WALL_LIMITS } from './domain/walls'
import type { UpdateBackgroundDto } from './dto/table-input.dto'
import type { AddWallsDto, AssignPlayersDto, CreateSceneDto, RenameSceneDto, SaveExploredDto, UpdateFogDto } from './dto/scene-input.dto'
import { TableEvents } from './realtime/table-events'
import { SCENE_NOT_FOUND, type SceneTarget, TableAccess } from './table-access.service'

const SCENE_SELECT = {
  id: true,
  name: true,
  backgroundUrl: true,
  backgroundX: true,
  backgroundY: true,
  backgroundWidth: true,
  showGrid: true,
  fogEnabled: true,
  fog: true,
  fogVersion: true,
  walls: true,
} satisfies Prisma.TableSceneSelect

/**
 * Cenas da mesa: cada uma é um tabuleiro com mapa, grade, névoa, peças e desenhos, e a
 * sua própria configuração (nada passa de uma cena para outra sozinho).
 * Cada jogador vê uma cena só (a principal, se o Mestre não escolheu outra); o Mestre
 * vê e prepara todas, e escolhe quem vai para onde.
 */
@Injectable()
export class TableScenesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: TableAccess,
    private readonly storage: StorageService,
    private readonly events: TableEvents,
  ) {}

  /** Tabuleiro de uma cena como `viewer` deve recebê-lo (Vida secreta escondida). */
  async board(sceneId: number, viewer: BoardViewer) {
    const scene = await this.prisma.tableScene.findUniqueOrThrow({
      where: { id: sceneId },
      select: {
        ...SCENE_SELECT,
        tokens: { orderBy: { id: 'asc' }, include: TOKEN_INCLUDE },
        drawings: { where: { removedAt: null }, orderBy: { id: 'asc' } },
        combat: { select: { round: true, turn: true, entries: true } },
        memories: { where: { userId: viewer.userId }, select: { version: true, spans: true } },
      },
    })
    const memory = scene.memories[0]
    return {
      ...toBoardScene(scene),
      tokens: scene.tokens.map((t) => tokenForViewer(toBoardToken(t), viewer)),
      drawings: scene.drawings.map(toBoardDrawing),
      /** Batalha em andamento na cena (`null` = nenhuma). */
      combat: boardCombat(scene.combat, scene.tokens),
      /** O que quem está olhando já viu nesta cena (penumbra): faixas `[y, x0, x1, …]`. */
      explored: memory && memory.version === scene.fogVersion ? readExplored(memory.spans) : [],
    }
  }

  /** (Mestre) Cenas da mesa, na ordem em que foram criadas. */
  async list(userId: number, tableId: number) {
    await this.access.requireMaster(userId, tableId)
    return this.summaries(tableId)
  }

  /** Lista para o Mestre (os jogadores não recebem: os nomes podem estragar surpresas), com quem está em cada uma. */
  async summaries(tableId: number) {
    const [main, players, scenes] = await Promise.all([
      this.access.activeSceneId(tableId),
      this.access.players(tableId),
      this.prisma.tableScene.findMany({
        where: { tableId },
        orderBy: { id: 'asc' },
        select: { id: true, name: true, _count: { select: { tokens: true } } },
      }),
    ])
    return scenes.map((s) => ({
      id: s.id,
      name: s.name,
      /** A principal (os jogadores novos entram nela). */
      active: s.id === main,
      tokenCount: s._count.tokens,
      /** Jogadores que estão vendo esta cena. */
      playerIds: playersIn(players, main, s.id),
    }))
  }

  /** (Mestre) Tabuleiro de qualquer cena (para preparar sem os jogadores verem). */
  async boardFor(userId: number, tableId: number, sceneId: number) {
    const me = await this.access.requireMaster(userId, tableId)
    const target = await this.access.sceneFor(me, sceneId)
    return this.board(target.id, { userId, isMaster: true })
  }

  async create(userId: number, tableId: number, dto: CreateSceneDto) {
    await this.access.requireMaster(userId, tableId)
    const names = await this.prisma.tableScene.findMany({ where: { tableId }, select: { name: true } })
    if (names.length >= SCENE_LIMITS.perTable) throw new BadRequestException(`Cada mesa pode ter até ${SCENE_LIMITS.perTable} cenas`)
    const scene = await this.prisma.tableScene.create({
      data: { tableId, name: dto.name ?? nextSceneName(names.map((n) => n.name)) },
      select: { id: true, name: true },
    })
    return { ...scene, active: false, tokenCount: 0, playerIds: [] as number[] }
  }

  async rename(userId: number, tableId: number, sceneId: number, dto: RenameSceneDto) {
    const target = await this.masterScene(userId, tableId, sceneId)
    await this.prisma.tableScene.update({ where: { id: target.id }, data: { name: dto.name } })
    if (audienceHasPlayers(target.audience, (await this.access.players(tableId)).length)) this.events.changed(tableId)
    return this.summaries(tableId)
  }

  /**
   * Apaga a cena com as peças e os desenhos dela (a principal não). Quem estava nela
   * volta para a principal (o banco solta a cena: `SetNull`).
   */
  async remove(userId: number, tableId: number, sceneId: number) {
    const target = await this.masterScene(userId, tableId, sceneId)
    const main = await this.access.activeSceneId(tableId)
    const problem = sceneDeleteError(target.id, main)
    if (problem) throw new ConflictException(problem)
    const inside = await this.prisma.tableMember.findMany({ where: { tableId, sceneId: target.id }, select: { userId: true } })
    await this.prisma.tableScene.delete({ where: { id: target.id } })
    if (inside.length) this.events.sceneActivated(tableId, main, inside.map((m) => m.userId))
  }

  /**
   * "Mostrar a todos": a cena vira a principal e todos os jogadores vão para ela.
   * As peças ficam onde estavam (cada cena tem a sua configuração; quem quiser coloca
   * o personagem pela aba Peças).
   */
  async activate(userId: number, tableId: number, sceneId: number) {
    const target = await this.masterScene(userId, tableId, sceneId)
    const players = await this.prisma.$transaction(async (tx) => {
      await tx.gameTable.update({ where: { id: tableId }, data: { activeSceneId: target.id } })
      await tx.tableMember.updateMany({ where: { tableId }, data: { sceneId: null } })
      return tx.tableMember.findMany({ where: { tableId, role: 'JOGADOR' }, select: { userId: true } })
    })
    this.events.sceneActivated(tableId, target.id, players.map((p) => p.userId))
    return this.summaries(tableId)
  }

  /** Leva os jogadores escolhidos para esta cena (saem da que estavam; cada um vê uma só). */
  async assignPlayers(userId: number, tableId: number, sceneId: number, dto: AssignPlayersDto) {
    const target = await this.masterScene(userId, tableId, sceneId)
    const ids = [...new Set(dto.userIds)]
    const main = await this.access.activeSceneId(tableId)
    const players = await this.access.players(tableId)
    if (ids.some((id) => !players.some((p) => p.userId === id))) throw new BadRequestException('Escolha só jogadores desta mesa')
    // Só quem muda de cena recebe o aviso (e recarrega a mesa)
    const moving = ids.filter((id) => placeOf(players.find((p) => p.userId === id)!, main) !== target.id)
    await this.prisma.tableMember.updateMany({ where: { tableId, userId: { in: ids } }, data: { sceneId: storedPlace(target.id, main) } })
    if (moving.length) this.events.sceneActivated(tableId, target.id, moving)
    return this.summaries(tableId)
  }

  // ── Mapa de fundo (Mestre) ───────────────────────────────

  /** Envia (ou troca) o mapa. A posição e o tamanho continuam os mesmos: trocar por outra versão do mapa não desalinha. */
  async uploadBackground(userId: number, tableId: number, sceneId: number | undefined, file: UploadedImage) {
    const target = await this.masterScene(userId, tableId, sceneId)
    const url = await this.storage.uploadSceneBackground(tableId, target.id, file)
    return this.save(userId, tableId, target, { backgroundUrl: url })
  }

  /** Move/redimensiona o mapa e/ou mostra/esconde a grade. */
  async updateBackground(userId: number, tableId: number, sceneId: number | undefined, dto: UpdateBackgroundDto) {
    const target = await this.masterScene(userId, tableId, sceneId)
    const current = await this.prisma.tableScene.findUniqueOrThrow({
      where: { id: target.id },
      select: { backgroundX: true, backgroundY: true, backgroundWidth: true },
    })
    const placement = normalizePlacement({ x: current.backgroundX, y: current.backgroundY, width: current.backgroundWidth }, dto)
    return this.save(userId, tableId, target, {
      backgroundX: placement.x,
      backgroundY: placement.y,
      backgroundWidth: placement.width,
      showGrid: dto.showGrid,
    })
  }

  /** Tira o mapa (a grade volta a aparecer, para a mesa não ficar sem referência). */
  async removeBackground(userId: number, tableId: number, sceneId: number | undefined) {
    const target = await this.masterScene(userId, tableId, sceneId)
    await this.save(userId, tableId, target, { backgroundUrl: null, showGrid: true })
  }

  // ── Névoa de guerra (Mestre) ─────────────────────────────

  /** Liga/desliga, revela/cobre um retângulo ou uma pincelada, ou cobre tudo de novo. */
  async updateFog(userId: number, tableId: number, sceneId: number, dto: UpdateFogDto) {
    const target = await this.masterScene(userId, tableId, sceneId)
    const current = await this.prisma.tableScene.findUniqueOrThrow({ where: { id: target.id }, select: { fog: true } })
    let rects = dto.reset ? [] : readFog(current.fog)
    // Cobrir tudo: os jogadores esquecem o que já tinham visto (outra versão da névoa)
    if (dto.reset) await this.prisma.tableSceneMemory.deleteMany({ where: { sceneId: target.id } })
    const shape: FogShape | undefined = dto.rect ?? (dto.brush && { shape: 'brush', ...dto.brush })
    if (shape) {
      const next = pushFogShape(rects, shape)
      if (!next) throw new BadRequestException('A névoa tem recortes demais. Use "Cobrir tudo" e revele de novo em áreas maiores.')
      rects = next
    }
    return this.save(userId, tableId, target, {
      fogEnabled: dto.enabled,
      ...(dto.reset || shape ? { fog: rects as unknown as Prisma.InputJsonValue } : {}),
      ...(dto.reset ? { fogVersion: { increment: 1 } } : {}),
    })
  }

  // ── Obstáculos (Mestre) ───────────────────────────────────

  /** Paredes novas (uma ou várias). As repetidas e as sem comprimento ficam de fora. */
  addWalls(userId: number, tableId: number, sceneId: number, dto: AddWallsDto) {
    return this.changeWalls(userId, tableId, sceneId, (walls) => {
      const next = addWalls(walls, dto.walls, () => randomBytes(6).toString('base64url'))
      if (!next) throw new BadRequestException(`Cada cena pode ter até ${WALL_LIMITS.perScene} paredes`)
      return next
    })
  }

  removeWall(userId: number, tableId: number, sceneId: number, wallId: string) {
    return this.changeWalls(userId, tableId, sceneId, (walls) => {
      const next = removeWall(walls, wallId)
      if (!next) throw new NotFoundException('Parede não encontrada')
      return next
    })
  }

  clearWalls(userId: number, tableId: number, sceneId: number) {
    return this.changeWalls(userId, tableId, sceneId, () => [])
  }

  // ── Penumbra (todos) ──────────────────────────────────────

  /**
   * Casas que o jogador acabou de ver (calculadas no navegador). Só na cena em que ele está
   * e na versão atual da névoa; fora disso (o Mestre, ou um aviso atrasado depois de trocar
   * de cena), nada é guardado.
   */
  async saveExplored(userId: number, tableId: number, sceneId: number, dto: SaveExploredDto) {
    const me = await this.access.membership(userId, tableId)
    const scene = await this.prisma.tableScene.findFirst({ where: { id: sceneId, tableId }, select: { id: true, fogVersion: true } })
    if (!scene) throw new NotFoundException(SCENE_NOT_FOUND)
    if (TablePolicy.canManage(me.role)) return
    // Cena em que o jogador não está: ele nem sabe que existe
    if (scene.id !== (await this.access.sceneOf(me))) throw new NotFoundException(SCENE_NOT_FOUND)
    if (dto.version !== scene.fogVersion) return

    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await this.prisma.tableSceneMemory.findUnique({ where: { sceneId_userId: { sceneId, userId } } })
      const base = current && current.version === scene.fogVersion ? readExplored(current.spans) : []
      const spans = mergeExplored(base, dto.spans)
      if (!spans) return
      const data = { version: scene.fogVersion, spans: spans as unknown as Prisma.InputJsonValue }
      if (!current) {
        const created = await this.prisma.tableSceneMemory.create({ data: { sceneId, userId, ...data } }).catch((err: { code?: string }) => {
          if (err.code === 'P2002') return null
          throw err
        })
        if (created) return
        continue // outra aba criou ao mesmo tempo: lê de novo
      }
      const { count } = await this.prisma.tableSceneMemory.updateMany({ where: { id: current.id, updatedAt: current.updatedAt }, data })
      if (count) return
    }
    throw new ConflictException('Não foi possível guardar o que você viu. Tente de novo.')
  }

  // ── auxiliares ────────────────────────────────────────────

  private async masterScene(userId: number, tableId: number, sceneId?: number): Promise<SceneTarget> {
    const me = await this.access.requireMaster(userId, tableId)
    return this.access.sceneFor(me, sceneId)
  }

  /** Lê, muda e grava as paredes com a cena travada (dois cliques rápidos não se perdem). */
  private async changeWalls(userId: number, tableId: number, sceneId: number, change: (walls: Wall[]) => Wall[]) {
    const target = await this.masterScene(userId, tableId, sceneId)
    const row = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "TableScene" WHERE id = ${target.id} FOR UPDATE`
      const current = await tx.tableScene.findUniqueOrThrow({ where: { id: target.id }, select: { walls: true } })
      const walls = change(readWalls(current.walls))
      return tx.tableScene.update({ where: { id: target.id }, data: { walls: walls as unknown as Prisma.InputJsonValue }, select: SCENE_SELECT })
    })
    const scene = toBoardScene(row)
    this.events.sceneChanged(tableId, scene, userId, target.audience)
    return scene
  }

  private async save(userId: number, tableId: number, target: SceneTarget, data: Prisma.TableSceneUpdateInput) {
    const row = await this.prisma.tableScene.update({ where: { id: target.id }, data, select: SCENE_SELECT }).catch(() => {
      throw new NotFoundException(SCENE_NOT_FOUND)
    })
    const scene = toBoardScene(row)
    this.events.sceneChanged(tableId, scene, userId, target.audience)
    return scene
  }
}
