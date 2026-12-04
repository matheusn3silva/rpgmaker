import { Module } from '@nestjs/common'
import { TableEvents } from './realtime/table-events'
import { TablesGateway } from './realtime/tables.gateway'
import { TablesController } from './tables.controller'
import { TablesService } from './tables.service'

@Module({
  controllers: [TablesController],
  providers: [TablesService, TableEvents, TablesGateway],
})
export class TablesModule {}
