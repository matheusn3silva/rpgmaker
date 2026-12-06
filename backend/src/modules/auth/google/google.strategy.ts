import { PassportStrategy } from '@nestjs/passport'
import type { User } from '@prisma/client'
import { Profile, Strategy } from 'passport-google-oauth20'
import type { UsersService } from '../../users/users.service'

export interface GoogleOAuthConfig {
  clientId: string
  clientSecret: string
  callbackUrl: string
}

/**
 * Estratégia "Entrar com Google".
 * É instanciada pelo AuthModule apenas se GOOGLE_CLIENT_ID/SECRET estiverem definidos.
 */
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    config: GoogleOAuthConfig,
    private readonly users: UsersService,
  ) {
    super({
      clientID: config.clientId,
      clientSecret: config.clientSecret,
      callbackURL: config.callbackUrl,
      scope: ['profile', 'email'],
    })
  }

  async validate(_accessToken: string, _refreshToken: string, profile: Profile): Promise<User> {
    const email = profile.emails?.[0]?.value
    if (!email) throw new Error('Perfil do Google sem e-mail')

    return this.users.findOrCreateGoogleUser(email, profile.displayName ?? '')
  }
}
