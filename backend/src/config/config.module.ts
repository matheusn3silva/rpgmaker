import { Global, Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { AppConfigService } from './app-config.service'
import { validateEnv } from './env.validation'

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      // Variáveis já definidas no ambiente (Docker, host, dotenv-cli) têm prioridade sobre o .env
      envFilePath: '.env',
      validate: validateEnv,
    }),
  ],
  providers: [AppConfigService],
  exports: [AppConfigService],
})
export class AppConfigModule {}
