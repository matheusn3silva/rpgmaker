import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { CreateMacroDto, ListMessagesQuery, RollDto, SendMessageDto, UpdateInventoryDto, UpdateSheetResourceDto, UpdateSheetStatusDto } from './dto/play-input.dto'
import { TablePlayService } from './table-play.service'

/** Chat, rolagens e ficha dos personagens dentro da mesa. */
@ApiTags('Mesas')
@ApiCookieAuth()
@Controller('tables/:id')
export class TablePlayController {
  constructor(private readonly play: TablePlayService) {}

  /** Últimas mensagens do chat (`before` = página anterior). */
  @Get('messages')
  listMessages(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Query() query: ListMessagesQuery) {
    return this.play.listMessages(user.id, id, query.before)
  }

  @Post('messages')
  sendMessage(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: SendMessageDto) {
    return this.play.sendMessage(user.id, id, dto.text, dto.tokenId)
  }

  /** Rola no servidor (livre, perícia ou rolagem pronta) e publica no chat. */
  @Post('rolls')
  roll(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Body() dto: RollDto) {
    return this.play.roll(user.id, id, dto)
  }

  /** Ficha do personagem da peça (dono ou Mestre). */
  @Get('tokens/:tokenId/sheet')
  sheet(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
  ) {
    return this.play.sheet(user.id, id, tokenId)
  }

  @Put('tokens/:tokenId/inventory')
  updateInventory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Body() dto: UpdateInventoryDto,
  ) {
    return this.play.updateInventory(user.id, id, tokenId, dto.inventory)
  }

  /** Máximos da ficha: Vida, Centelha, Brasa, Alma e Movimento (dono ou Mestre). */
  @Put('tokens/:tokenId/sheet-status')
  updateSheetStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Body() dto: UpdateSheetStatusDto,
  ) {
    return this.play.updateSheetStatus(user.id, id, tokenId, dto)
  }

  /** Recurso, Marcas ou Marcador da ficha própria do sistema (dono ou Mestre). */
  @Put('tokens/:tokenId/sheet-resource')
  updateSheetResource(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Body() dto: UpdateSheetResourceDto,
  ) {
    return this.play.updateSheetResource(user.id, id, tokenId, dto.field, dto.current)
  }

  @Post('tokens/:tokenId/macros')
  addMacro(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Body() dto: CreateMacroDto,
  ) {
    return this.play.addMacro(user.id, id, tokenId, dto)
  }

  @Delete('tokens/:tokenId/macros/:macroId')
  @HttpCode(204)
  removeMacro(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Param('macroId', ParseIdPipe) macroId: number,
  ) {
    return this.play.removeMacro(user.id, id, tokenId, macroId)
  }
}
