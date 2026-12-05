import { Body, Controller, Get, Put } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { LoginRateLimit } from '../../common/security/rate-limit'
import { ChangePasswordDto, UpdateNameDto } from './dto/user-input.dto'
import { UsersService } from './users.service'

@ApiTags('Usuário')
@ApiCookieAuth()
@Controller('user')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** Perfil do usuário logado. */
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.users.getProfile(user.id)
  }

  @Put('name')
  async updateName(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateNameDto) {
    await this.users.updateName(user.id, dto.name)
    return { message: 'Nome atualizado com sucesso' }
  }

  @Put('password')
  @LoginRateLimit()
  async changePassword(@CurrentUser() user: AuthenticatedUser, @Body() dto: ChangePasswordDto) {
    await this.users.changePassword(user.id, dto.currentPassword, dto.newPassword)
    return { message: 'Senha alterada com sucesso' }
  }
}
