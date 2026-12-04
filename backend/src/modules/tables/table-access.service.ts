import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import type { TableMember } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE } from './board.mapper'
import { TablePolicy } from './domain/table-policy'

export const TABLE_NOT_FOUND = 'Mesa não encontrada'
export const ONLY_MASTER = 'Só o Mestre pode fazer isso'
const TOKEN_NOT_FOUND = 'Peça não encontrada'
const NOT_YOUR_TOKEN = 'Você só controla as suas peças'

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
    return row
  }

  /** Peça controlável que é de um personagem (ficha, inventário, perícias). */
  async controllableCharacterToken(userId: number, tableId: number, tokenId: number) {
    const row = await this.controllableToken(userId, tableId, tokenId)
    if (!row.characterId || !row.character) throw new NotFoundException('Criaturas não têm ficha')
    return { ...row, characterId: row.characterId, character: row.character }
  }
}
