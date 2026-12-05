import { type ExecutionContext, Injectable } from '@nestjs/common'
import { Throttle, ThrottlerGuard, type ThrottlerModuleOptions } from '@nestjs/throttler'

const MINUTE = 60_000

/**
 * Limite de pedidos por IP (contra robôs que tentam senhas ou enchem o servidor).
 * O padrão é folgado: a mesa faz muitos pedidos (mover peças, rolar dados).
 * As rotas de login e de e-mail têm limites próprios, bem menores (AUTH_LIMITS).
 */
export const DEFAULT_LIMIT = { ttl: MINUTE, limit: 600 }

export const AUTH_LIMITS = {
  /** Tentativas de senha. */
  login: { ttl: MINUTE, limit: 10 },
  /** Cadastro e pedidos que mandam e-mail (evita usar o app para mandar spam). */
  email: { ttl: MINUTE, limit: 5 },
} as const

export const RATE_LIMIT_MESSAGE = 'Muitas tentativas. Espere um minuto e tente de novo.'

export function rateLimitOptions(enabled: boolean): ThrottlerModuleOptions {
  return {
    throttlers: [{ name: 'default', ...DEFAULT_LIMIT }],
    skipIf: () => !enabled,
    errorMessage: RATE_LIMIT_MESSAGE,
  }
}

/** Decorators para as rotas de autenticação. */
export const LoginRateLimit = () => Throttle({ default: AUTH_LIMITS.login })
export const EmailRateLimit = () => Throttle({ default: AUTH_LIMITS.email })

/** O limite vale para as rotas HTTP; o WebSocket da mesa só avisa e não passa por aqui. */
@Injectable()
export class HttpRateLimitGuard extends ThrottlerGuard {
  override canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return Promise.resolve(true)
    return super.canActivate(context)
  }
}
