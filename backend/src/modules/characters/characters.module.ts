import { Module } from '@nestjs/common'
import { StorageModule } from '../storage/storage.module'
import { TablesModule } from '../tables/tables.module'
import { CharacterSkillsService } from './character-skills.service'
import { CharactersController } from './characters.controller'
import { CharactersService } from './characters.service'

@Module({
  // TablesModule: avisar as mesas quando um personagem (e as peças dele) é excluído
  imports: [StorageModule, TablesModule],
  controllers: [CharactersController],
  providers: [CharactersService, CharacterSkillsService],
})
export class CharactersModule {}
