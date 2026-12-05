import { Body, Controller, Get, HttpCode, Post, Query, Req, Res, UseGuards } from '@nestjs/common'
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger'
import type { User } from '@prisma/client'
import type { Request, Response } from 'express'
import type { AuthenticatedUser } from '../../common/auth/authenticated-user'
import { CurrentUser } from '../../common/auth/current-user.decorator'
import { Public } from '../../common/auth/public.decorator'
import { EmailRateLimit, LoginRateLimit } from '../../common/security/rate-limit'
import { AppConfigService } from '../../config/app-config.service'
import { AuthCookieService } from './auth-cookie.service'
import { AuthService, GENERIC_FORGOT_MESSAGE } from './auth.service'
import { EmailDto, LoginDto, RegisterDto, ResetPasswordDto } from './dto/auth-input.dto'
import { GoogleAuthGuard } from './google/google-auth.guard'

@ApiTags('Autenticação')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly cookie: AuthCookieService,
    private readonly config: AppConfigService,
  ) {}

  /** Dados do usuário logado (usado pelo frontend para saber se há sessão). */
  @Get('me')
  @ApiCookieAuth()
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.auth.me(user.id)
  }

  @Public()
  @Post('register')
  @EmailRateLimit()
  async register(@Body() dto: RegisterDto) {
    await this.auth.register(dto)
    return { message: 'Cadastro realizado. Verifique seu email.' }
  }

  @Public()
  @Post('resend-verification')
  @EmailRateLimit()
  @HttpCode(200)
  async resendVerification(@Body() dto: EmailDto) {
    return { message: await this.auth.resendVerification(dto.email) }
  }

  @Public()
  @Get('verify-email')
  @LoginRateLimit()
  async verifyEmail(@Query('token') token?: string) {
    await this.auth.verifyEmail(token ?? '')
    return { message: 'Email verificado com sucesso. Você já pode fazer login.' }
  }

  @Public()
  @Post('login')
  @LoginRateLimit()
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const token = await this.auth.login(dto.email, dto.password)
    this.cookie.set(res, token)
    return { message: 'Login realizado com sucesso' }
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    this.cookie.clear(res)
    return { message: 'Logout realizado' }
  }

  @Public()
  @Post('forgot-password')
  @EmailRateLimit()
  @HttpCode(200)
  async forgotPassword(@Body() dto: EmailDto) {
    await this.auth.forgotPassword(dto.email)
    return { message: GENERIC_FORGOT_MESSAGE }
  }

  @Public()
  @Post('reset-password')
  @LoginRateLimit()
  @HttpCode(200)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.auth.resetPassword(dto.token, dto.password)
    return { message: 'Senha redefinida com sucesso.' }
  }

  /** Inicia o login com Google (redireciona para o Google). */
  @Public()
  @Get('google')
  @UseGuards(GoogleAuthGuard)
  google() {
    // O GoogleAuthGuard faz o redirecionamento
  }

  /** Retorno do Google: cria a sessão e volta para o frontend. */
  @Public()
  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  googleCallback(@Req() req: Request & { user: User }, @Res() res: Response) {
    this.cookie.set(res, this.auth.signToken(req.user))
    res.redirect(`${this.config.frontendUrl}/characters`)
  }
}
