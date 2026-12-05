import 'reflect-metadata'
import { Logger } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { setupApp } from './app.setup'
import { AppConfigService } from './config/app-config.service'

async function bootstrap() {
  const app = setupApp(await NestFactory.create(AppModule))
  app.enableShutdownHooks()

  const port = app.get(AppConfigService).port
  await app.listen(port)
  Logger.log(`🚀 Server rodando na porta ${port} — docs em /docs`, 'Bootstrap')
}

void bootstrap()
