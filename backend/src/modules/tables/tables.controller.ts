import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { CreateTableDto, JoinTableDto, MoveTokenDto, SelectCharacterDto, UpdateTableDto } from './dto/table-input.dto'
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

  /** (Mestre) Renomeia / muda a descrição. */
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

  /** Escolhe o personagem que leva para a mesa (`null` = nenhum). */
  @Put(':id/character')
  selectCharacter(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: SelectCharacterDto,
  ) {
    return this.tables.selectCharacter(user.id, id, dto.characterId)
  }

  /** Move uma peça no tabuleiro (Mestre: qualquer uma; Jogador: a do seu personagem). */
  @Patch(':id/tokens/:tokenId')
  moveToken(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Body() dto: MoveTokenDto,
  ) {
    return this.tables.moveToken(user.id, id, tokenId, dto)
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
