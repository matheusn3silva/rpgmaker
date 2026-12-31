import type { INestApplication } from '@nestjs/common'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { createValidationPipe } from './common/pipes/validation.pipe'
import { CorsIoAdapter } from './common/realtime/socket-io.adapter'
import { AppConfigService } from './config/app-config.service'
import { LOCAL_UPLOADS_ROUTE, StorageService } from './modules/storage/storage.service'

/**
 * Tamanho máximo do corpo de um pedido em JSON. O padrão do body-parser (100 KB) não deixava
 * salvar uma história longa; aqui cabe a maior história aceita (`HISTORY_MAX`, com os acentos,
 * que ocupam mais de 1 byte) e a ficha. O Caddy (deploy/Caddyfile) aceita até 8 MB.
 */
export const JSON_BODY_LIMIT = '4mb'

/**
 * Configuração HTTP compartilhada entre o servidor (main.ts) e os testes e2e,
 * para que os testes exercitem exatamente o mesmo app.
 */
export function setupApp(app: INestApplication): INestApplication {
  const config = app.get(AppConfigService)

  // Cabeçalhos de segurança (nosniff, HSTS, sem iframe de outros sites…). A API só devolve JSON
  // e arquivos, então sem CSP (que quebraria o Swagger); as fotos em /uploads podem ser usadas
  // pelo site no mesmo domínio (api.DOMAIN → DOMAIN é "same-site").
  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'same-site' } }))
  // Atrás do Caddy/Cloudflare, o IP do jogador (para o limite de pedidos) vem do proxy
  if (config.trustProxy > 0) (app as NestExpressApplication).set('trust proxy', config.trustProxy)
  app.use(cookieParser())
  app.enableCors({ origin: config.frontendUrl, credentials: true })
  // Depois do CORS, para o navegador conseguir ler a mensagem do erro 413
  ;(app as NestExpressApplication).useBodyParser('json', { limit: JSON_BODY_LIMIT })
  app.useWebSocketAdapter(new CorsIoAdapter(app, config.frontendUrl)) // tempo real da Mesa
  app.useGlobalPipes(createValidationPipe())

  // Sem Supabase, as fotos ficam no disco e são servidas pela própria API.
  const storage = app.get(StorageService)
  if (storage.usesLocalDisk) {
    ;(app as NestExpressApplication).useStaticAssets(storage.localDir, {
      prefix: LOCAL_UPLOADS_ROUTE,
      // Impede o navegador de "adivinhar" outro tipo de conteúdo para um arquivo enviado.
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    })
  }

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('RPG Maker API')
      .setDescription('API de fichas de personagem do RPG Maker')
      .setVersion(process.env.npm_package_version ?? '2.0.0')
      .addCookieAuth('token')
      .build(),
  )
  SwaggerModule.setup('docs', app, document, { customSiteTitle: 'RPG Maker API Docs' })

  return app
}
