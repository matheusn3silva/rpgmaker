import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { imageUploadOptions } from '../../common/uploads/image-upload.options'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiConsumes } from '@nestjs/swagger'
import { AssignPlayersDto, AddWallsDto, CreateSceneDto, RenameSceneDto, SaveExploredDto, UpdateFogDto } from './dto/scene-input.dto'
import { UpdateBackgroundDto } from './dto/table-input.dto'
import { TableScenesService } from './table-scenes.service'

/** (Mestre) Cenas da mesa: preparar, trocar a que todos veem, mapa e névoa de cada uma. */
@ApiTags('Mesas')
@ApiCookieAuth()
@Controller('tables/:id/scenes')
export class TableScenesController {
  constructor(private readonly scenes: TableScenesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.scenes.list(user.id, id)
  }

  /** Nova cena vazia (sem nome: "Cena 2", "Cena 3"…). */
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: CreateSceneDto) {
    return this.scenes.create(user.id, id, dto)
  }

  /** Tabuleiro de uma cena (para preparar sem os jogadores verem). */
  @Get(':sceneId/board')
  board(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Param('sceneId', ParseIdPipe) sceneId: number) {
    return this.scenes.boardFor(user.id, id, sceneId)
  }

  @Patch(':sceneId')
  rename(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('sceneId', ParseIdPipe) sceneId: number,
    @Body() dto: RenameSceneDto,
  ) {
    return this.scenes.rename(user.id, id, sceneId, dto)
  }

  /** Apaga a cena com as peças e os desenhos dela (a ativa não). */
  @Delete(':sceneId')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Param('sceneId', ParseIdPipe) sceneId: number) {
    return this.scenes.remove(user.id, id, sceneId)
  }

  /** Mostra esta cena para todos: vira a principal e todos os jogadores vão para ela (as peças não). */
  @Post(':sceneId/activate')
  @HttpCode(200)
  activate(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Param('sceneId', ParseIdPipe) sceneId: number) {
    return this.scenes.activate(user.id, id, sceneId)
  }

  /** Leva os jogadores escolhidos para esta cena (cada jogador vê uma cena só). */
  @Post(':sceneId/players')
  @HttpCode(200)
  assignPlayers(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('sceneId', ParseIdPipe) sceneId: number,
    @Body() dto: AssignPlayersDto,
  ) {
    return this.scenes.assignPlayers(user.id, id, sceneId, dto)
  }

  /** Névoa de guerra: ligar/desligar, revelar/cobrir um retângulo, cobrir tudo. */
  @Patch(':sceneId/fog')
  fog(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('sceneId', ParseIdPipe) sceneId: number,
    @Body() dto: UpdateFogDto,
  ) {
    return this.scenes.updateFog(user.id, id, sceneId, dto)
  }

  /** (Mestre) Paredes que bloqueiam a visão das peças na névoa. */
  @Post(':sceneId/walls')
  @HttpCode(200)
  addWalls(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('sceneId', ParseIdPipe) sceneId: number,
    @Body() dto: AddWallsDto,
  ) {
    return this.scenes.addWalls(user.id, id, sceneId, dto)
  }

  @Delete(':sceneId/walls/:wallId')
  removeWall(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('sceneId', ParseIdPipe) sceneId: number,
    @Param('wallId') wallId: string,
  ) {
    return this.scenes.removeWall(user.id, id, sceneId, wallId)
  }

  /** (Mestre) Tira todas as paredes da cena. */
  @Delete(':sceneId/walls')
  clearWalls(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Param('sceneId', ParseIdPipe) sceneId: number) {
    return this.scenes.clearWalls(user.id, id, sceneId)
  }

  /** O que a pessoa acabou de ver com as suas peças (penumbra). Só na cena que todos veem. */
  @Post(':sceneId/explored')
  @HttpCode(204)
  async explored(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('sceneId', ParseIdPipe) sceneId: number,
    @Body() dto: SaveExploredDto,
  ) {
    await this.scenes.saveExplored(user.id, id, sceneId, dto)
  }

  /** Mapa de fundo da cena (multipart, campo `image`, até 5MB, JPG/PNG/WebP). */
  @Post(':sceneId/background')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image', imageUploadOptions))
  uploadBackground(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('sceneId', ParseIdPipe) sceneId: number,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Nenhuma imagem enviada')
    return this.scenes.uploadBackground(user.id, id, sceneId, file)
  }

  @Patch(':sceneId/background')
  updateBackground(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('sceneId', ParseIdPipe) sceneId: number,
    @Body() dto: UpdateBackgroundDto,
  ) {
    return this.scenes.updateBackground(user.id, id, sceneId, dto)
  }

  @Delete(':sceneId/background')
  @HttpCode(204)
  removeBackground(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Param('sceneId', ParseIdPipe) sceneId: number) {
    return this.scenes.removeBackground(user.id, id, sceneId)
  }
}
