import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { ClassesService } from './classes.service'
import { CreateClassDto, ListClassesQuery, UpdateClassDto } from './dto/class-input.dto'

@ApiTags('Classes')
@ApiCookieAuth()
@Controller('classes')
export class ClassesController {
  constructor(private readonly classes: ClassesService) {}

  /** Classes que você pode usar: as oficiais, as suas, as públicas e as dos Mestres das suas mesas. */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListClassesQuery) {
    return this.classes.list(user.id, query.systemId)
  }

  /** Classe com as habilidades. */
  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.classes.findOne(user.id, id)
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateClassDto) {
    return this.classes.create(user.id, dto)
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: UpdateClassDto) {
    return this.classes.update(user.id, id, dto)
  }

  /** Não exclui classe em uso numa ficha (409). */
  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.classes.remove(user.id, id)
  }

  /** Cópia privada (oficial, pública ou de um Mestre), para adaptar. */
  @Post(':id/copy')
  copy(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.classes.copy(user.id, id)
  }
}
