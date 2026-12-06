import { Body, Controller, Delete, Param, Post } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { ParseIdPipe } from '../../common/pipes/parse-id.pipe'
import { AddEffectDto, HitTokenDto, TokenDeathDto } from './dto/combat-input.dto'
import { TableCombatService } from './table-combat.service'

/** Combate na mesa: dano/cura e efeitos (buffs/debuffs) das peças. Dono da peça ou Mestre. */
@ApiTags('Mesas')
@ApiCookieAuth()
@Controller('tables/:id/tokens/:tokenId')
export class TableCombatController {
  constructor(private readonly combat: TableCombatService) {}

  /** Dano (o escudo absorve primeiro) ou cura (até a Vida máxima). */
  @Post('hit')
  hit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Body() dto: HitTokenDto,
  ) {
    return this.combat.hit(user.id, id, tokenId, dto)
  }

  /** (Mestre) A peça sem Vida morreu, ou volta à vida. */
  @Post('death')
  setDeath(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Body() dto: TokenDeathDto,
  ) {
    return this.combat.setDeath(user.id, id, tokenId, dto.dead)
  }

  /** Põe um efeito na peça. */
  @Post('effects')
  addEffect(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Body() dto: AddEffectDto,
  ) {
    return this.combat.addEffect(user.id, id, tokenId, dto)
  }

  /** Tira um efeito da peça. */
  @Delete('effects/:effectId')
  removeEffect(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIdPipe) id: number,
    @Param('tokenId', ParseIdPipe) tokenId: number,
    @Param('effectId') effectId: string,
  ) {
    return this.combat.removeEffect(user.id, id, tokenId, effectId)
  }
}
