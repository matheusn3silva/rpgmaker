import { Module } from '@nestjs/common'
import { StorageModule } from '../storage/storage.module'
import { TableEvents } from './realtime/table-events'
import { TablesGateway } from './realtime/tables.gateway'
import { TableAccess } from './table-access.service'
import { TableContentsController } from './table-contents.controller'
import { TableContentsService } from './table-contents.service'
import { TablePlayController } from './table-play.controller'
import { TablePlayService } from './table-play.service'
import { TablesController } from './tables.controller'
import { TablesService } from './tables.service'

@Module({
  imports: [StorageModule],
  controllers: [TablesController, TablePlayController, TableContentsController],
  providers: [TableAccess, TablesService, TablePlayService, TableContentsService, TableEvents, TablesGateway],
  exports: [TableEvents],
})
export class TablesModule {}
