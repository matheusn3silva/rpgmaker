import { Module } from '@nestjs/common'
import { StorageModule } from '../storage/storage.module'
import { TableEvents } from './realtime/table-events'
import { TablesGateway } from './realtime/tables.gateway'
import { TableAccess } from './table-access.service'
import { TableBattleController } from './table-battle.controller'
import { TableBattleService } from './table-battle.service'
import { TableCombatController } from './table-combat.controller'
import { TableCombatService } from './table-combat.service'
import { TableContentsController } from './table-contents.controller'
import { TableContentsService } from './table-contents.service'
import { TableJournalController } from './table-journal.controller'
import { TableJournalService } from './table-journal.service'
import { TablePlayController } from './table-play.controller'
import { TableScenesController } from './table-scenes.controller'
import { TableScenesService } from './table-scenes.service'
import { TableSheetSync } from './table-sheet-sync.service'
import { TablePlayService } from './table-play.service'
import { TablesController } from './tables.controller'
import { TablesService } from './tables.service'

@Module({
  imports: [StorageModule],
  controllers: [TablesController, TablePlayController, TableCombatController, TableBattleController, TableContentsController, TableJournalController, TableScenesController],
  providers: [
    TableAccess,
    TablesService,
    TablePlayService,
    TableCombatService,
    TableBattleService,
    TableContentsService,
    TableJournalService,
    TableScenesService,
    TableEvents,
    TablesGateway,
    TableSheetSync,
  ],
  // TableSheetSync: a ficha salva na tela do personagem avisa as mesas abertas
  exports: [TableEvents, TableSheetSync],
})
export class TablesModule {}
