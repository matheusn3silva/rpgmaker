import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { AUTH_LIMITS, RATE_LIMIT_MESSAGE } from '../src/common/security/rate-limit'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp } from './helpers'

// Nos outros testes o limite fica desligado (eles fazem muitos logins seguidos); aqui, ligado.
let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  process.env.THROTTLE_IN_TESTS = '1'
  ;({ app, prisma } = await createTestApp())
  await clearDatabase(prisma)
})

afterAll(async () => {
  delete process.env.THROTTLE_IN_TESTS
  await app.close()
})

describe('limite de pedidos e cabeçalhos de segurança', () => {
  it(`login: depois de ${AUTH_LIMITS.login.limit} tentativas no minuto, responde 429 em PT-BR`, async () => {
    for (let i = 0; i < AUTH_LIMITS.login.limit; i++) {
      await http().post('/auth/login').send({ email: 'ninguem@test.com', password: 'errada123' }).expect(401)
    }
    const blocked = await http().post('/auth/login').send({ email: 'ninguem@test.com', password: 'errada123' })
    expect(blocked.status).toBe(429)
    expect(blocked.body.message).toBe(RATE_LIMIT_MESSAGE)
  })

  it('cada rota tem a sua conta: o bloqueio do login não trava o resto', async () => {
    expect((await http().get('/auth/me')).status).toBe(401)
  })

  it('respostas saem com os cabeçalhos do helmet', async () => {
    const res = await http().get('/auth/me')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['cross-origin-resource-policy']).toBe('same-site')
    expect(res.headers['x-powered-by']).toBeUndefined()
  })
})
