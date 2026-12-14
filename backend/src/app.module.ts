import { Module } from '@nestjs/common'
import { APP_FILTER, APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { ThrottlerModule } from '@nestjs/throttler'
import { JwtAuthGuard } from './common/auth/jwt-auth.guard'
import { SESSION_TTL_SECONDS } from './common/auth/session'
import { HttpRateLimitGuard, rateLimitOptions } from './common/security/rate-limit'
import { HttpExceptionFilter } from './common/filters/http-exception.filter'
import { AppConfigService } from './config/app-config.service'
import { AppConfigModule } from './config/config.module'
import { AuthModule } from './modules/auth/auth.module'
import { CharactersModule } from './modules/characters/characters.module'
import { ClassesModule } from './modules/classes/classes.module'
import { ProficienciesModule } from './modules/proficiencies/proficiencies.module'
import { SystemsModule } from './modules/systems/systems.module'
import { CreaturesModule } from './modules/creatures/creatures.module'
import { NpcsModule } from './modules/npcs/npcs.module'
import { WorldsModule } from './modules/worlds/worlds.module'
import { TablesModule } from './modules/tables/tables.module'
import { UsersModule } from './modules/users/users.module'
import { PrismaModule } from './prisma/prisma.module'

@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    JwtModule.registerAsync({
      global: true,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        secret: config.jwtSecret,
        signOptions: { expiresIn: SESSION_TTL_SECONDS },
      }),
    }),
    ThrottlerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => rateLimitOptions(config.rateLimitEnabled),
    }),
    AuthModule,
    UsersModule,
    CharactersModule,
    ClassesModule,
    ProficienciesModule,
    TablesModule,
    SystemsModule,
    CreaturesModule,
    NpcsModule,
    WorldsModule,
  ],
  providers: [
    // Primeiro o limite de pedidos por IP (vale também para quem não está logado)
    { provide: APP_GUARD, useClass: HttpRateLimitGuard },
    // Toda rota exige login, exceto as marcadas com @Public()
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {}
