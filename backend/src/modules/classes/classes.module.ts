import { Module } from '@nestjs/common'
import { TablesModule } from '../tables/tables.module'
import { ClassesController } from './classes.controller'
import { ClassesService } from './classes.service'

/** Classes de personagem (as 3 oficiais do RPG Maker + as dos usuários). Avisa as mesas quando uma classe muda. */
@Module({
  imports: [TablesModule],
  controllers: [ClassesController],
  providers: [ClassesService],
})
export class ClassesModule {}
