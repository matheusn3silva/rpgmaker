import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import type { TableMember } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE } from './board.mapper'
import { placeOf, sceneAudience, type SceneAudience } from './domain/scene-rules'
import { TablePolicy } from './domain/table-policy'

export const TABLE_NOT_FOUND = 'Mesa não encontrada'
export const ONLY_MASTER = 'Só o Mestre pode fazer isso'
const TOKEN_NOT_FOUND = 'Peça não encontrada'
const NOT_YOUR_TOKEN = 'Você só controla as suas peças'
export const SCENE_NOT_FOUND = 'Cena não encontrada'
const ONLY_YOUR_SCENE = 'Você só mexe na cena em que está'

/** Cena onde uma ação acontece e quem fica sabendo dela. */
export interface SceneTarget {
  id: number
  /** Quem recebe os avisos, além do Mestre: todos os jogadores ou só os que estão na cena. */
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
    // Peça de outra cena: o jogador nem a vê
    if (!(await this.seesScene(me, row.sceneId))) throw new NotFoundException(TOKEN_NOT_FOUND)
    return row
  }

  /**
   * A peça existe nesta mesa, está na cena que o usuário vê e ele pode aplicar dano, cura
   * e efeitos nela (qualquer membro: `TablePolicy.canAffectToken`). Devolve também o membro.
   */
  async affectableToken(userId: number, tableId: number, tokenId: number) {
    const me = await this.membership(userId, tableId)
    const row = await this.prisma.tableToken.findFirst({ where: { id: tokenId, tableId }, include: TOKEN_INCLUDE })
    if (!row || !(await this.seesScene(me, row.sceneId))) throw new NotFoundException(TOKEN_NOT_FOUND)
    if (!TablePolicy.canAffectToken(me.role)) throw new ForbiddenException(NOT_YOUR_TOKEN)
    return { row, me }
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
    if (!(await this.seesScene(me, sceneId))) throw new NotFoundException(TOKEN_NOT_FOUND)
    return { rows, sceneId }
  }

  /**
   * Cena principal (onde os jogadores entram; quem não tem cena própria fica nela).
   * Se a mesa ficou sem nenhuma (não deveria), cria a "Cena 1".
   */
  async activeSceneId(tableId: number): Promise<number> {
    const table = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { activeSceneId: true } })
    if (table.activeSceneId !== null) return table.activeSceneId
    const first = await this.prisma.tableScene.findFirst({ where: { tableId }, orderBy: { id: 'asc' }, select: { id: true } })
    const id = first?.id ?? (await this.prisma.tableScene.create({ data: { tableId, name: 'Cena 1' }, select: { id: true } })).id
    await this.prisma.gameTable.update({ where: { id: tableId }, data: { activeSceneId: id } })
    return id
  }

  /** Cena que este membro vê: o jogador, a dele (ou a principal); o Mestre, a principal (as outras ele abre pelo id). */
  async sceneOf(me: TableMember): Promise<number> {
    const main = await this.activeSceneId(me.tableId)
    return TablePolicy.canManage(me.role) ? main : placeOf(me, main)
  }

  /** O membro vê esta cena? (O Mestre vê todas.) */
  async seesScene(me: TableMember, sceneId: number): Promise<boolean> {
    return TablePolicy.canManage(me.role) || sceneId === (await this.sceneOf(me))
  }

  /** Jogadores da mesa com a cena em que cada um está. */
  async players(tableId: number) {
    return this.prisma.tableMember.findMany({ where: { tableId, role: 'JOGADOR' }, select: { userId: true, sceneId: true }, orderBy: { joinedAt: 'asc' } })
  }

  /** Quem fica sabendo do que acontece nesta cena: o Mestre e os jogadores que estão nela. */
  async audienceOf(tableId: number, sceneId: number): Promise<SceneAudience> {
    const [main, players] = await Promise.all([this.activeSceneId(tableId), this.players(tableId)])
    return sceneAudience(players, main, sceneId)
  }

  /**
   * Cena onde a ação acontece: a do membro (padrão) ou, só o Mestre, qualquer outra da
   * mesa (ele prepara e acompanha todas). O jogador só age na cena em que está.
   */
  async sceneFor(me: TableMember, sceneId?: number): Promise<SceneTarget> {
    const own = await this.sceneOf(me)
    let id = own
    if (sceneId !== undefined && sceneId !== own) {
      if (!TablePolicy.canManage(me.role)) throw new ForbiddenException(ONLY_YOUR_SCENE)
      const scene = await this.prisma.tableScene.findFirst({ where: { id: sceneId, tableId: me.tableId }, select: { id: true } })
      if (!scene) throw new NotFoundException(SCENE_NOT_FOUND)
      id = scene.id
    }
    return { id, audience: await this.audienceOf(me.tableId, id) }
  }

  /** Peça controlável que é de um personagem (ficha, inventário, perícias). */
  async controllableCharacterToken(userId: number, tableId: number, tokenId: number) {
    const row = await this.controllableToken(userId, tableId, tokenId)
    if (!row.characterId || !row.character) throw new NotFoundException('Criaturas não têm ficha')
    return { ...row, characterId: row.characterId, character: row.character }
  }
}
