import { Injectable } from '@nestjs/common'
import type { CookieOptions, Response } from 'express'
import { AUTH_COOKIE } from '../../common/auth/jwt-auth.guard'
import { AppConfigService } from '../../config/app-config.service'

export const SESSION_TTL_MS = 60 * 60 * 1000 // 1h, igual ao JWT

/** Grava e apaga o cookie de sessão com as MESMAS opções (requisito para o navegador apagar). */
@Injectable()
export class AuthCookieService {
  constructor(private readonly config: AppConfigService) {}

  set(res: Response, token: string): void {
    res.cookie(AUTH_COOKIE, token, { ...this.baseOptions(), maxAge: SESSION_TTL_MS })
  }

  clear(res: Response): void {
    res.clearCookie(AUTH_COOKIE, this.baseOptions())
  }

  private baseOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.config.isProduction,
      domain: this.config.cookieDomain,
    }
  }
}
