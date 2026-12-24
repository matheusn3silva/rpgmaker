import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE, toBoardToken, tokenMaximums } from './board.mapper'
import { hpWithinMax, renamedPiece } from './domain/piece-sync'
import { TableEvents } from './realtime/table-events'
import { TableAccess } from './table-access.service'

/**
 * Ficha salva fora da mesa (na tela do personagem: os dados, a foto e as habilidades; na do
 * bestiário ou na do NPC): avisa as mesas onde ele tem peça, para quem está com elas abertas ver a
 * mudança na hora.
 */

/** Criatura do bestiário ou NPC do Mestre. */
export type PieceKind = 'creature' | 'npc'

/** O que a peça copia da criatura/NPC ao ser colocada (e acompanha quando a ficha é salva). */
export interface PieceCopy {
  oldName: string
  name: string
  maxHp: number
  dexterity: number
}
@Injectable()
export class TableSheetSync {
  private readonly logger = new Logger(TableSheetSync.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly access: TableAccess,
    private readonly events: TableEvents,
  ) {}

  /**
   * `sheet:changed` (com `fromEditor`) uma vez por mesa: quem está com a Ficha dele aberta a recarrega.
   * Com `tokens`, as peças também vão de novo para todos (`token:updated`), porque elas mostram o nome,
   * a foto, o Grau, a classe e os máximos da ficha; as habilidades não aparecem na peça.
   * Falhar aqui não desfaz o que foi salvo: só fica sem o aviso.
   */
  async characterSaved(characterId: number, byUserId: number, { tokens }: { tokens: boolean }): Promise<void> {
    try {
      const rows = await this.prisma.tableToken.findMany({ where: { characterId }, include: TOKEN_INCLUDE })
      for (const tableId of new Set(rows.map((row) => row.tableId))) this.events.sheetChanged(tableId, characterId, byUserId, true)
      if (!tokens) return
      for (const row of rows) this.events.tokenUpdated(row.tableId, toBoardToken(row), byUserId, await this.access.audienceOf(row.tableId, row.sceneId))
    } catch (err) {
      this.logger.warn(`Falha ao avisar as mesas do personagem ${characterId}: ${String(err)}`)
    }
  }

  /**
   * Criatura ou NPC salvos (`domain/piece-sync.ts`): com `copy`, as peças ganham o nome (com o número
   * das cópias), a Vitalidade máxima (a atual não passa dela) e a DES novos; sem ele (só a imagem
   * mudou), vão de novo como estão. A imagem, os Pulsos e as Defesas vêm da ficha a cada leitura.
   * Todas as peças vão para quem está nas mesas (`token:updated`) e o Mestre recarrega a ficha e as
   * listas (`sheet:changed` com `creatureId` ou `npcId`), também nas mesas dele sem a peça.
   */
  async pieceSaved(kind: PieceKind, id: number, byUserId: number, copy: PieceCopy | null): Promise<void> {
    try {
      const rows = await this.prisma.tableToken.findMany({ where: kind === 'creature' ? { creatureId: id } : { npcId: id }, include: TOKEN_INCLUDE })
      for (const row of rows) {
        const current = copy
          ? await this.prisma.tableToken.update({
              where: { id: row.id },
              data: {
                ...(row.name !== null && { name: renamedPiece(row.name, copy.oldName, copy.name) }),
                maxHp: copy.maxHp,
                dexterity: copy.dexterity,
                // Com os efeitos que mudam a Vida máxima, o teto é o máximo já modificado
                hp: hpWithinMax(row.hp, tokenMaximums({ ...row, maxHp: copy.maxHp }).maxHp),
              },
              include: TOKEN_INCLUDE,
            })
          : row
        this.events.tokenUpdated(row.tableId, toBoardToken(current), byUserId, await this.access.audienceOf(row.tableId, row.sceneId))
      }
      await this.noticeMaster(kind, id, byUserId, rows.map((r) => r.tableId))
    } catch (err) {
      this.logger.warn(`Falha ao avisar as mesas ${kind === 'creature' ? 'da criatura' : 'do NPC'} ${id}: ${String(err)}`)
    }
  }

  /** Criatura ou NPC excluídos: o Mestre tira das listas (as peças já foram avisadas com `table:changed`). */
  async pieceRemoved(kind: PieceKind, id: number, byUserId: number, tableIds: readonly number[]): Promise<void> {
    try {
      await this.noticeMaster(kind, id, byUserId, tableIds)
    } catch (err) {
      this.logger.warn(`Falha ao avisar as mesas ${kind === 'creature' ? 'da criatura' : 'do NPC'} ${id}: ${String(err)}`)
    }
  }

  /** `sheet:changed` nas mesas com a peça e nas mesas em que o dono é o Mestre (as listas das Peças). */
  private async noticeMaster(kind: PieceKind, id: number, byUserId: number, tableIds: readonly number[]) {
    const mastered = await this.prisma.tableMember.findMany({ where: { userId: byUserId, role: 'MESTRE' }, select: { tableId: true } })
    const piece = kind === 'creature' ? { creatureId: id } : { npcId: id }
    for (const tableId of new Set([...tableIds, ...mastered.map((m) => m.tableId)])) this.events.pieceSheetChanged(tableId, piece, byUserId)
  }
}
