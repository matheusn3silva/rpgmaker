import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import {
  CreateDrawingDto,
  CreateTableDto,
  JoinTableDto,
  PlaceTokenDto,
  UpdateTableDto,
  UpdateTokenDto,
} from './dto/table-input.dto'
import { TablesService } from './tables.service'

@ApiTags('Mesas')
@ApiCookieAuth()
@Controller('tables')
export class TablesController {
  constructor(private readonly tables: TablesService) {}

  /** Mesas de que o usuário participa. */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.tables.listForUser(user.id)
  }

  /** Cria uma mesa; quem cria é o Mestre. */
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTableDto) {
    return this.tables.create(user.id, dto)
  }

  /** Entra numa mesa pelo código do convite. */
  @Post('join')
  @HttpCode(200)
  join(@CurrentUser() user: AuthenticatedUser, @Body() dto: JoinTableDto) {
    return this.tables.join(user.id, dto.code)
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.tables.findOne(user.id, id)
  }

  /** (Mestre) Renomeia / troca a regra de RPG. */
  @Patch(':id')
  update(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: UpdateTableDto) {
    return this.tables.update(user.id, id, dto)
  }

  /** (Mestre) Exclui a mesa. */
  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.tables.remove(user.id, id)
  }

  /** Coloca uma peça perto da casa (x, y): um personagem seu ou (Mestre) uma criatura. */
  @Post(':id/tokens')
  placeToken(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: PlaceTokenDto) {
    return this.tables.placeToken(user.id, id, dto)
  }

  /** Move a peça e/ou muda a Vida/Centelha atuais (Mestre: qualquer uma; Jogador: as suas). */
  @Patch(':id/tokens/:tokenId')
  updateToken(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Body() dto: UpdateTokenDto,
  ) {
    return this.tables.updateToken(user.id, id, tokenId, dto)
  }

  /** Tira a peça do tabuleiro. */
  @Delete(':id/tokens/:tokenId')
  @HttpCode(204)
  removeToken(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
  ) {
    return this.tables.removeToken(user.id, id, tokenId)
  }

  /** Desenha no tabuleiro (qualquer membro). */
  @Post(':id/drawings')
  addDrawing(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: CreateDrawingDto) {
    return this.tables.addDrawing(user.id, id, dto)
  }

  /** (Mestre) Apaga todos os desenhos. */
  @Delete(':id/drawings')
  @HttpCode(204)
  clearDrawings(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.tables.clearDrawings(user.id, id)
  }

  /** Apaga um desenho (o autor ou o Mestre). */
  @Delete(':id/drawings/:drawingId')
  @HttpCode(204)
  removeDrawing(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('drawingId', ParseIdPipe) drawingId: number,
  ) {
    return this.tables.removeDrawing(user.id, id, drawingId)
  }

  /** (Jogador) Sai da mesa. */
  @Post(':id/leave')
  @HttpCode(204)
  leave(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.tables.leave(user.id, id)
  }

  /** (Mestre) Remove um jogador. */
  @Delete(':id/members/:userId')
  removeMember(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('userId', ParseIdPipe) memberUserId: number,
  ) {
    return this.tables.removeMember(user.id, id, memberUserId)
  }

  /** (Mestre) Gera um novo código de convite (o link antigo deixa de funcionar). */
  @Post(':id/invite-code')
  @HttpCode(200)
  regenerateInvite(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number) {
    return this.tables.regenerateInvite(user.id, id)
  }
}
