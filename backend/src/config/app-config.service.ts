import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

/**
 * Acesso tipado às configurações da aplicação.
 * Centraliza nomes de variáveis e valores padrão que antes estavam
 * espalhados pelas rotas (ex.: domínio do cookie fixo no código).
 */
@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService) {}

  get isProduction(): boolean {
    return this.config.get<string>('NODE_ENV') === 'production'
  }

  get isTest(): boolean {
    return this.config.get<string>('NODE_ENV') === 'test'
  }

  get port(): number {
    return Number(this.config.get<string>('PORT') ?? 3000)
  }

  get frontendUrl(): string {
    return this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:5173'
  }

  get jwtSecret(): string {
    return this.config.getOrThrow<string>('JWT_SECRET')
  }

  /** Domínio do cookie de sessão. Em produção mantém o padrão histórico se COOKIE_DOMAIN não for definido. */
  get cookieDomain(): string | undefined {
    const fromEnv = this.config.get<string>('COOKIE_DOMAIN')
    if (fromEnv) return fromEnv
    return this.isProduction ? '.rpgmaker.net.br' : undefined
  }

  get resendApiKey(): string | undefined {
    return this.config.get<string>('RESEND_API_KEY') || undefined
  }

  get emailFrom(): string {
    return this.config.get<string>('EMAIL_FROM') ?? 'RPG Maker <noreply@rpgmaker.com>'
  }

  get google(): { clientId: string; clientSecret: string; callbackUrl: string } | null {
    const clientId = this.config.get<string>('GOOGLE_CLIENT_ID')
    const clientSecret = this.config.get<string>('GOOGLE_CLIENT_SECRET')
    if (!clientId || !clientSecret) return null

    return {
      clientId,
      clientSecret,
      callbackUrl:
        this.config.get<string>('GOOGLE_CALLBACK_URL') ?? 'http://localhost:3000/auth/google/callback',
    }
  }

  get supabase(): { url: string; serviceRoleKey: string } | null {
    const url = this.config.get<string>('SUPABASE_URL')
    const serviceRoleKey = this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY')
    if (!url || !serviceRoleKey) return null
    return { url, serviceRoleKey }
  }
}
