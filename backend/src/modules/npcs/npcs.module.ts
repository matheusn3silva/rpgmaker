import { Module } from '@nestjs/common'
import { StorageModule } from '../storage/storage.module'
import { TablesModule } from '../tables/tables.module'
import { NpcsController } from './npcs.controller'
import { NpcsService } from './npcs.service'

/** NPCs do Mestre. Avisa as mesas quando a imagem de um NPC muda. */
@Module({
  imports: [TablesModule, StorageModule],
  controllers: [NpcsController],
  providers: [NpcsService],
})
export class NpcsModule {}
