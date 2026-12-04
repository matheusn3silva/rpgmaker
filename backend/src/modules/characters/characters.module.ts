import { Module } from '@nestjs/common'
import { StorageModule } from '../storage/storage.module'
import { CharacterSkillsService } from './character-skills.service'
import { CharactersController } from './characters.controller'
import { CharactersService } from './characters.service'

@Module({
  imports: [StorageModule],
  controllers: [CharactersController],
  providers: [CharactersService, CharacterSkillsService],
})
export class CharactersModule {}
