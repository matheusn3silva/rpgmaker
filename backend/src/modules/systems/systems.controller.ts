import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { CreateSystemDto, UpdateSystemDto } from './dto/system-input.dto'
import { SystemsService } from './systems.service'

@ApiTags('Sistemas de RPG')
@ApiCookieAuth()
@Controller('systems')
export class SystemsController {
  constructor(private readonly systems: SystemsService) {}

  /** O oficial, os seus e os públicos (da comunidade). */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.systems.list(user.id)
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.systems.findOne(user.id, id)
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateSystemDto) {
    return this.systems.create(user.id, dto)
  }

  /** (Dono) Edita o sistema; as mesas que o usam recarregam. */
  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: UpdateSystemDto) {
    return this.systems.update(user.id, id, dto)
  }

  /** (Dono) Exclui, se nenhuma mesa usar o sistema. */
  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.systems.remove(user.id, id)
  }

  /** Cria uma cópia privada para adaptar (inclusive do oficial). */
  @Post(':id/copy')
  copy(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.systems.copy(user.id, id)
  }
}
