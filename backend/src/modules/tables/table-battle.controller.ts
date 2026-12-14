import { Body, Controller, Delete, HttpCode, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { AddCombatantDto, EndTurnDto, NextRoundDto, RollInitiativeDto, StartBattleDto, UpdateCombatantDto } from './dto/combat-input.dto'
import { SceneQuery } from './dto/scene-input.dto'
import { TableBattleService } from './table-battle.service'

/**
 * Batalha da cena (`?sceneId=`; padrão: a ativa): fila de iniciativa, turnos e rodadas.
 * A iniciativa é um teste: cada um rola a da sua peça e a ordem sai sozinha. O Mestre
 * organiza; quem está na vez (ou o Mestre) finaliza a ação.
 */
@ApiTags('Mesas')
@ApiCookieAuth()
@Controller('tables/:id/combat')
export class TableBattleController {
  constructor(private readonly battle: TableBattleService) {}

  /** (Mestre) Começa a rolagem de iniciativa (sem `tokenIds`: todas as peças vivas da cena). */
  @Post()
  start(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Query() query: SceneQuery, @Body() dto: StartBattleDto) {
    return this.battle.start(user.id, id, query.sceneId, dto)
  }

  /** Rola a iniciativa das peças (de quem controla cada uma: o dono ou o Mestre). */
  @Post('initiative')
  @HttpCode(200)
  rollInitiative(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Query() query: SceneQuery, @Body() dto: RollInitiativeDto) {
    return this.battle.rollInitiative(user.id, id, query.sceneId, dto)
  }

  /** (Mestre) Não espera mais ninguém: o servidor rola pelas peças que faltam e a batalha começa. */
  @Post('initiative/finish')
  @HttpCode(200)
  finishInitiative(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Query() query: SceneQuery) {
    return this.battle.finishInitiative(user.id, id, query.sceneId)
  }

  /** (Mestre) Termina a batalha. */
  @Delete()
  @HttpCode(204)
  end(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Query() query: SceneQuery) {
    return this.battle.end(user.id, id, query.sceneId)
  }

  /** Finaliza a ação de quem está na vez (`tokenId` = de quem é a vez que termina). */
  @Post('end-turn')
  @HttpCode(200)
  endTurn(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Query() query: SceneQuery, @Body() dto: EndTurnDto) {
    return this.battle.endTurn(user.id, id, query.sceneId, dto.tokenId)
  }

  /** (Mestre) Passa a rodada (`round` = a rodada que termina). */
  @Post('next-round')
  @HttpCode(200)
  nextRound(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Query() query: SceneQuery, @Body() dto: NextRoundDto) {
    return this.battle.nextRound(user.id, id, query.sceneId, dto.round)
  }

  /** (Mestre) Põe uma peça da cena na batalha. */
  @Post('entries')
  addCombatant(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIdPipe) id: number, @Query() query: SceneQuery, @Body() dto: AddCombatantDto) {
    return this.battle.addCombatant(user.id, id, query.sceneId, dto)
  }

  /** (Mestre) Muda a posição de uma peça na fila. */
  @Patch('entries/:tokenId')
  updateCombatant(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Query() query: SceneQuery,
    @Body() dto: UpdateCombatantDto,
  ) {
    return this.battle.updateCombatant(user.id, id, query.sceneId, tokenId, dto)
  }

  /** (Mestre) Tira uma peça da batalha (ela continua no tabuleiro). */
  @Delete('entries/:tokenId')
  removeCombatant(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Query() query: SceneQuery,
  ) {
    return this.battle.removeCombatant(user.id, id, query.sceneId, tokenId)
  }
}
