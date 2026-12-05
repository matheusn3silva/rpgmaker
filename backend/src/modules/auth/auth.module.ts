import { Module } from '@nestjs/common'
import { PassportModule } from '@nestjs/passport'
import { AppConfigService } from '../../config/app-config.service'
import { MailModule } from '../mail/mail.module'
import { UsersModule } from '../users/users.module'
import { UsersService } from '../users/users.service'
import { AuthCookieService } from './auth-cookie.service'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { GoogleAuthGuard } from './google/google-auth.guard'
import { GoogleStrategy } from './google/google.strategy'

@Module({
  imports: [PassportModule, UsersModule, MailModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthCookieService,
    GoogleAuthGuard,
    {
      // Só registra a estratégia do Google se ela estiver configurada (como no código antigo)
      provide: GoogleStrategy,
      inject: [AppConfigService, UsersService],
      useFactory: (config: AppConfigService, users: UsersService) =>
        config.google ? new GoogleStrategy(config.google, users) : null,
    },
  ],
})
export class AuthModule {}
