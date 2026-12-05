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
import { CreaturesService } from './creatures.service'
import { CreateCreatureDto, UpdateCreatureDto } from './dto/creature-input.dto'

@ApiTags('Bestiário')
@ApiCookieAuth()
@Controller('creatures')
export class CreaturesController {
  constructor(private readonly creatures: CreaturesService) {}

  /** As criaturas do seu bestiário (por nome). */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.creatures.list(user.id)
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.creatures.findOne(user.id, id)
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateCreatureDto) {
    return this.creatures.create(user.id, dto)
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: UpdateCreatureDto) {
    return this.creatures.update(user.id, id, dto)
  }

  /** As peças dela continuam nas mesas (sem a imagem). */
  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.creatures.remove(user.id, id)
  }

  /** Imagem da criatura (multipart, campo `image`, até 5MB, JPG/PNG/WebP). Aparece na peça. */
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
    return this.creatures.uploadImage(user.id, id, file)
  }

  @Delete(':id/image')
  removeImage(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.creatures.removeImage(user.id, id)
  }
}
