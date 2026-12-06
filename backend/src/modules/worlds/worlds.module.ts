import { Module } from '@nestjs/common'
import { TablesModule } from '../tables/tables.module'
import { WorldsController } from './worlds.controller'
import { WorldsService } from './worlds.service'

/** Mundos (o cenário das campanhas do Mestre). Avisa as mesas quando um mundo muda. */
@Module({
  imports: [TablesModule],
  controllers: [WorldsController],
  providers: [WorldsService],
})
export class WorldsModule {}
