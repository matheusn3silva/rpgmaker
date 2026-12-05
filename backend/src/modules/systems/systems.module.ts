import { Module } from '@nestjs/common'
import { TablesModule } from '../tables/tables.module'
import { SystemsController } from './systems.controller'
import { SystemsService } from './systems.service'

/** Sistemas de RPG (o oficial + os criados pelos usuários). Avisa as mesas quando um sistema muda. */
@Module({
  imports: [TablesModule],
  controllers: [SystemsController],
  providers: [SystemsService],
})
export class SystemsModule {}
