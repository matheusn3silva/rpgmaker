import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiConsumes, ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { StorageService } from '../storage/storage.service'
import { CharacterSkillsService } from './character-skills.service'
import { CharactersService } from './characters.service'
import { CharacterInputDto } from './dto/character-input.dto'
import { ListCharactersQuery } from './dto/list-characters.query'
import { CreateSkillDto, UpdateSkillDto } from './dto/skill-input.dto'
import { imageUploadOptions } from '../../common/uploads/image-upload.options'

@ApiTags('Personagens')
@ApiCookieAuth()
@Controller('characters')
export class CharactersController {
  constructor(
    private readonly characters: CharactersService,
    private readonly skills: CharacterSkillsService,
    private readonly storage: StorageService,
  ) {}

  /** Lista os personagens do usuário logado (paginado, mais recentes primeiro). */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListCharactersQuery) {
    return this.characters.list(user.id, query.page, query.limit, { systemId: query.systemId, worldId: query.worldId, search: query.search })
  }

  /** Ficha completa do personagem. */
  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.characters.findOne(user.id, id)
  }

  /** Cria o personagem com atributos, status e perícias. A Centelha é calculada no servidor. */
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CharacterInputDto) {
    return this.characters.create(user.id, dto)
  }

  /** Substitui a ficha do personagem. A Centelha é recalculada. */
  @Put(':id')
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: CharacterInputDto,
  ) {
    await this.characters.update(user.id, id, dto)
    return { message: 'Personagem atualizado' }
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    await this.characters.remove(user.id, id)
    return { message: 'Personagem deletado com sucesso' }
  }

  /** Envia a foto do personagem (multipart, campo `photo`, até 5MB, JPG/PNG/WebP). */
  @Post(':id/photo')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('photo', imageUploadOptions))
  async uploadPhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Nenhuma imagem enviada')

    await this.characters.assertOwnership(user.id, id)
    const url = await this.storage.uploadCharacterPhoto(user.id, id, file)
    const photoUrl = await this.characters.updatePhotoUrl(user.id, id, url)
    return { photoUrl }
  }

  // ── Habilidades próprias ─────────────────────────────

  @Post(':characterId/skills')
  createSkill(
    @CurrentUser() user: AuthenticatedUser,
    @Param('characterId', ParseIdPipe) characterId: number,
    @Body() dto: CreateSkillDto,
  ) {
    return this.skills.create(user.id, characterId, dto)
  }

  @Put(':characterId/skills/:skillId')
  updateSkill(
    @CurrentUser() user: AuthenticatedUser,
    @Param('characterId', ParseIdPipe) characterId: number,
    @Param('skillId', ParseIdPipe) skillId: number,
    @Body() dto: UpdateSkillDto,
  ) {
    return this.skills.update(user.id, characterId, skillId, dto)
  }

  @Delete(':characterId/skills/:skillId')
  async removeSkill(
    @CurrentUser() user: AuthenticatedUser,
    @Param('characterId', ParseIdPipe) characterId: number,
    @Param('skillId', ParseIdPipe) skillId: number,
  ) {
    await this.skills.remove(user.id, characterId, skillId)
    return { message: 'Habilidade removida' }
  }
}
