import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiConsumes, ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { imageUploadOptions } from '../../common/uploads/image-upload.options'
import { NpcsService } from './npcs.service'
import { CreateNpcDto, UpdateNpcDto } from './dto/npc-input.dto'

@ApiTags('NPCs')
@ApiCookieAuth()
@Controller('npcs')
export class NpcsController {
  constructor(private readonly npcs: NpcsService) {}

  /** Os seus NPCs (por nome). Só você vê a ficha. */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.npcs.list(user.id)
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.npcs.findOne(user.id, id)
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateNpcDto) {
    return this.npcs.create(user.id, dto)
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: UpdateNpcDto) {
    return this.npcs.update(user.id, id, dto)
  }

  /** As peças dele continuam nas mesas (sem a imagem e a ficha). */
  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.npcs.remove(user.id, id)
  }

  /** Imagem do NPC (multipart, campo `image`, até 5MB, JPG/PNG/WebP). Aparece na peça. */
  @Post(':id/image')
  @HttpCode(200)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('image', imageUploadOptions))
  uploadImage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('Nenhuma imagem enviada')
    return this.npcs.uploadImage(user.id, id, file)
  }

  @Delete(':id/image')
  removeImage(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.npcs.removeImage(user.id, id)
  }
}
