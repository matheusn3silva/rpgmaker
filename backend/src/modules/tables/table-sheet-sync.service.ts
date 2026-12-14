import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE, toBoardToken } from './board.mapper'
import { TableEvents } from './realtime/table-events'
import { TableAccess } from './table-access.service'

/**
 * Ficha salva fora da mesa (na tela do personagem: os dados, a foto e as habilidades): avisa as
 * mesas onde o personagem tem peça, para quem está com elas abertas ver a mudança na hora.
 */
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
}
