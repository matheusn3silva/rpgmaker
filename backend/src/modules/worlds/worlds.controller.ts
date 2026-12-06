import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { CreateWorldDto, UpdateWorldDto } from './dto/world-input.dto'
import { WorldsService } from './worlds.service'

@ApiTags('Mundos')
@ApiCookieAuth()
@Controller('worlds')
export class WorldsController {
  constructor(private readonly worlds: WorldsService) {}

  /** Os seus mundos e os das mesas onde você joga. */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.worlds.list(user.id)
  }

  /** O mundo com o livro e as suas mesas nele (dono ou jogador de uma mesa dele). */
  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.worlds.findOne(user.id, id)
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateWorldDto) {
    return this.worlds.create(user.id, dto)
  }

  /** (Dono) Edita; as mesas do mundo recarregam. */
  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: UpdateWorldDto) {
    return this.worlds.update(user.id, id, dto)
  }

  /** (Dono) Exclui; as mesas, as fichas e as criaturas dele ficam sem mundo. */
  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.worlds.remove(user.id, id)
  }
}
