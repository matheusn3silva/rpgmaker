import { Module } from '@nestjs/common'
import { StorageModule } from '../storage/storage.module'
import { TablesModule } from '../tables/tables.module'
import { CreaturesController } from './creatures.controller'
import { CreaturesService } from './creatures.service'

/** Bestiário do Mestre. Avisa as mesas quando a imagem de uma criatura muda. */
@Module({
  imports: [TablesModule, StorageModule],
  controllers: [CreaturesController],
  providers: [CreaturesService],
})
export class CreaturesModule {}
