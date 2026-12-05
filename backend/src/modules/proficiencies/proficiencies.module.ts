import { Module } from '@nestjs/common'
import { ProficienciesController } from './proficiencies.controller'
import { ProficienciesService } from './proficiencies.service'

@Module({
  controllers: [ProficienciesController],
  providers: [ProficienciesService],
})
export class ProficienciesModule {}
