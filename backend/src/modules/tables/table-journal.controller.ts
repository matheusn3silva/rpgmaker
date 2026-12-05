import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { CreateJournalEntryDto, ListJournalQuery, UpdateJournalEntryDto } from './dto/journal-input.dto'
import { TableJournalService } from './table-journal.service'

/** Registro da aventura: o diário da mesa, escrito por todos. */
@ApiTags('Mesas')
@ApiCookieAuth()
@Controller('tables/:id/journal')
export class TableJournalController {
  constructor(private readonly journal: TableJournalService) {}

  /** Mais recentes primeiro (20 por vez; `before` = página anterior). */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Query() query: ListJournalQuery) {
    return this.journal.list(user.id, id, query.before)
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: CreateJournalEntryDto) {
    return this.journal.create(user.id, id, dto)
  }

  /** (Autor ou Mestre) */
  @Patch(':entryId')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('entryId', ParseIdPipe) entryId: number,
    @Body() dto: UpdateJournalEntryDto,
  ) {
    return this.journal.update(user.id, id, entryId, dto)
  }

  /** (Autor ou Mestre) */
  @Delete(':entryId')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Param('entryId', ParseIdPipe) entryId: number) {
    return this.journal.remove(user.id, id, entryId)
  }
}
