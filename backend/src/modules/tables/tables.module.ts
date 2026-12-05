import { Module } from '@nestjs/common'
import { StorageModule } from '../storage/storage.module'
import { TableEvents } from './realtime/table-events'
import { TablesGateway } from './realtime/tables.gateway'
import { TableAccess } from './table-access.service'
import { TablePlayController } from './table-play.controller'
import { TablePlayService } from './table-play.service'
import { TablesController } from './tables.controller'
import { TablesService } from './tables.service'

@Module({
  imports: [StorageModule],
  controllers: [TablesController, TablePlayController],
  providers: [TableAccess, TablesService, TablePlayService, TableEvents, TablesGateway],
  exports: [TableEvents],
})
export class TablesModule {}
