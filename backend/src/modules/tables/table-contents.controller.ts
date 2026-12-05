import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiConsumes, ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { imageUploadOptions } from '../../common/uploads/image-upload.options'
import { CreateContentDto, UpdateContentDto } from './dto/content-input.dto'
import { TableContentsService } from './table-contents.service'

/** Conteúdos da mesa: o Mestre prepara e revela; cada jogador vê o que foi revelado para ele. */
@ApiTags('Mesas')
@ApiCookieAuth()
@Controller('tables/:id/contents')
export class TableContentsController {
  constructor(private readonly contents: TableContentsService) {}

  /** Mestre: todos. Jogador: os revelados para todos ou para ele. */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.contents.list(user.id, id)
  }

  /** (Mestre) Novo conteúdo, começa escondido. */
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: CreateContentDto) {
    return this.contents.create(user.id, id, dto)
  }

  /** (Mestre) Edita, revela (TODOS / ESCOLHIDOS + sharedWith) ou esconde. */
  @Patch(':contentId')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('contentId', ParseIdPipe) contentId: number,
    @Body() dto: UpdateContentDto,
  ) {
    return this.contents.update(user.id, id, contentId, dto)
  }

  @Delete(':contentId')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Param('contentId', ParseIdPipe) contentId: number) {
    return this.contents.remove(user.id, id, contentId)
  }

  /** (Mestre) Imagem do conteúdo (multipart, campo `image`, até 5MB, JPG/PNG/WebP). */
  @Post(':contentId/image')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image', imageUploadOptions))
  uploadImage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('contentId', ParseIdPipe) contentId: number,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Nenhuma imagem enviada')
    return this.contents.uploadImage(user.id, id, contentId, file)
  }

  @Delete(':contentId/image')
  removeImage(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Param('contentId', ParseIdPipe) contentId: number) {
    return this.contents.removeImage(user.id, id, contentId)
  }
}
