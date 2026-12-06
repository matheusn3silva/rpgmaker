import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import type { TableMember } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE } from './board.mapper'
import { TablePolicy } from './domain/table-policy'
import type { SceneAudience } from './realtime/table-events'

export const TABLE_NOT_FOUND = 'Mesa não encontrada'
export const ONLY_MASTER = 'Só o Mestre pode fazer isso'
const TOKEN_NOT_FOUND = 'Peça não encontrada'
const NOT_YOUR_TOKEN = 'Você só controla as suas peças'
export const SCENE_NOT_FOUND = 'Cena não encontrada'
const ONLY_MASTER_SCENES = 'Só o Mestre mexe nas cenas que estão sendo preparadas'

/** Cena onde uma ação acontece e quem fica sabendo dela. */
export interface SceneTarget {
  id: number
  /** `all` = cena ativa (todos veem); `master` = cena em preparo (só o Mestre). */
  audience: SceneAudience
}

/** Checagens de acesso usadas por todos os services da Mesa. */
@Injectable()
export class TableAccess {
  constructor(private readonly prisma: PrismaService) {}

  /** Quem não é membro recebe 404 (não revela que a mesa existe). */
  async membership(userId: number, tableId: number): Promise<TableMember> {
    const member = await this.prisma.tableMember.findUnique({ where: { tableId_userId: { tableId, userId } } })
    if (!member) throw new NotFoundException(TABLE_NOT_FOUND)
    return member
  }

  async requireMaster(userId: number, tableId: number): Promise<TableMember> {
    const member = await this.membership(userId, tableId)
    if (!TablePolicy.canManage(member.role)) throw new ForbiddenException(ONLY_MASTER)
    return member
  }

  /** A peça existe nesta mesa e o usuário pode controlá-la (dono ou Mestre)? */
  async controllableToken(userId: number, tableId: number, tokenId: number) {
    const me = await this.membership(userId, tableId)
    const row = await this.prisma.tableToken.findFirst({ where: { id: tokenId, tableId }, include: TOKEN_INCLUDE })
    if (!row) throw new NotFoundException(TOKEN_NOT_FOUND)
    if (!TablePolicy.canControlToken(me.role, row.ownerId === userId)) throw new ForbiddenException(NOT_YOUR_TOKEN)
    // Peça de uma cena em preparo: o jogador nem a vê
    if (!TablePolicy.canManage(me.role) && (await this.audienceOf(tableId, row.sceneId)) === 'master') throw new NotFoundException(TOKEN_NOT_FOUND)
    return row
  }

  /**
   * Várias peças desta mesa, todas controláveis pelo usuário (dono ou Mestre) e da mesma
   * cena. Mesmas regras de `controllableToken`, uma vez só para o grupo.
   */
  async controllableTokens(userId: number, tableId: number, tokenIds: number[]) {
    const me = await this.membership(userId, tableId)
    const rows = await this.prisma.tableToken.findMany({ where: { id: { in: tokenIds }, tableId }, include: TOKEN_INCLUDE })
    if (rows.length !== new Set(tokenIds).size) throw new NotFoundException(TOKEN_NOT_FOUND)
    if (rows.some((row) => !TablePolicy.canControlToken(me.role, row.ownerId === userId))) throw new ForbiddenException(NOT_YOUR_TOKEN)
    const sceneId = rows[0]!.sceneId
    if (rows.some((row) => row.sceneId !== sceneId)) throw new BadRequestException('As peças precisam estar na mesma cena')
    if (!TablePolicy.canManage(me.role) && (await this.audienceOf(tableId, sceneId)) === 'master') throw new NotFoundException(TOKEN_NOT_FOUND)
    return { rows, sceneId }
  }

  /** Cena que os jogadores veem. Se a mesa ficou sem nenhuma (não deveria), cria a "Cena 1". */
  async activeSceneId(tableId: number): Promise<number> {
    const table = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { activeSceneId: true } })
    if (table.activeSceneId !== null) return table.activeSceneId
    const first = await this.prisma.tableScene.findFirst({ where: { tableId }, orderBy: { id: 'asc' }, select: { id: true } })
    const id = first?.id ?? (await this.prisma.tableScene.create({ data: { tableId, name: 'Cena 1' }, select: { id: true } })).id
    await this.prisma.gameTable.update({ where: { id: tableId }, data: { activeSceneId: id } })
    return id
  }

  /** Quem fica sabendo do que acontece nesta cena: todos (ativa) ou só o Mestre (em preparo). */
  async audienceOf(tableId: number, sceneId: number): Promise<SceneAudience> {
    return sceneId === (await this.activeSceneId(tableId)) ? 'all' : 'master'
  }

  /**
   * Cena onde a ação acontece: a ativa (padrão) ou, só o Mestre, outra da mesma mesa
   * que ele está preparando.
   */
  async sceneFor(me: TableMember, sceneId?: number): Promise<SceneTarget> {
    const active = await this.activeSceneId(me.tableId)
    if (sceneId === undefined || sceneId === active) return { id: active, audience: 'all' }
    if (!TablePolicy.canManage(me.role)) throw new ForbiddenException(ONLY_MASTER_SCENES)
    const scene = await this.prisma.tableScene.findFirst({ where: { id: sceneId, tableId: me.tableId }, select: { id: true } })
    if (!scene) throw new NotFoundException(SCENE_NOT_FOUND)
    return { id: scene.id, audience: 'master' }
  }

  /** Peça controlável que é de um personagem (ficha, inventário, perícias). */
  async controllableCharacterToken(userId: number, tableId: number, tokenId: number) {
    const row = await this.controllableToken(userId, tableId, tokenId)
    if (!row.characterId || !row.character) throw new NotFoundException('Criaturas não têm ficha')
    return { ...row, characterId: row.characterId, character: row.character }
  }
}
