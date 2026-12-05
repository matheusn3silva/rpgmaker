import { ExecutionContext, Injectable, ServiceUnavailableException } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { AppConfigService } from '../../../config/app-config.service'

/** Dispara o fluxo OAuth do Google; responde 503 se o login com Google não estiver configurado. */
@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  constructor(private readonly config: AppConfigService) {
    super()
  }

  override canActivate(context: ExecutionContext) {
    if (!this.config.google) {
      throw new ServiceUnavailableException('Login com Google não configurado')
    }
    return super.canActivate(context)
  }

  override getAuthenticateOptions() {
    return {
      session: false,
      // Antes o redirecionamento de falha era relativo ao backend ("/login"), que não existe lá
      failureRedirect: `${this.config.frontendUrl}/login`,
    }
  }
}
