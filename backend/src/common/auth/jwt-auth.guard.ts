import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'
import type { AuthenticatedUser, JwtPayload } from './authenticated-user'
import { IS_PUBLIC_KEY } from './public.decorator'

export const AUTH_COOKIE = 'token'

/**
 * Guard global: exige o cookie `token` (JWT) em todas as rotas, exceto as marcadas com @Public().
 * Substitui o antigo `auth.middleware.js`, mantendo as mesmas mensagens.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (isPublic) return true

    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>()
    const token: string | undefined = request.cookies?.[AUTH_COOKIE]

    if (!token) {
      throw new UnauthorizedException('Não autenticado')
    }

    try {
      const payload = this.jwt.verify<JwtPayload>(token)
      request.user = { id: payload.id, email: payload.email }
      return true
    } catch {
      throw new UnauthorizedException('Token inválido')
    }
  }
}
