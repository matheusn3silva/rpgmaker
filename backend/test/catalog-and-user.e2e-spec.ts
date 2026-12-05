import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, ensureClass, ensureProficiency, loginAs, TEST_PASSWORD } from './helpers'

let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

describe('Classes', () => {
  it('lista classes e detalha com habilidades', async () => {
    const cookie = await loginAs(app, prisma, 'u@test.com')
    const ashen = await ensureClass(prisma, 'ASHEN')

    const list = await http().get('/classes').set('Cookie', cookie)
    expect(list.status).toBe(200)
    expect(list.body.some((c: { id: number }) => c.id === ashen.id)).toBe(true)

    const detail = await http().get(`/classes/${ashen.id}`).set('Cookie', cookie)
    expect(detail.status).toBe(200)
    expect(Array.isArray(detail.body.skills)).toBe(true)
  })

  it('retorna 404 para classe inexistente (antes: 200 com null)', async () => {
    const cookie = await loginAs(app, prisma, 'u@test.com')
    const res = await http().get('/classes/99999').set('Cookie', cookie)
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('Classe não encontrada')
  })

  it('exige login', async () => {
    expect((await http().get('/classes')).status).toBe(401)
  })
})

describe('Perícias', () => {
  it('lista perícias', async () => {
    const cookie = await loginAs(app, prisma, 'u@test.com')
    await ensureProficiency(prisma, 'Investigação')

    const res = await http().get('/proficiencies').set('Cookie', cookie)
    expect(res.status).toBe(200)
    expect(res.body.some((p: { name: string }) => p.name === 'Investigação')).toBe(true)
  })
})

describe('Usuário', () => {
  it('GET /user/me retorna perfil', async () => {
    const cookie = await loginAs(app, prisma, 'perfil@test.com')
    const res = await http().get('/user/me').set('Cookie', cookie)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ email: 'perfil@test.com', name: 'Test User', verified: true })
  })

  it('PUT /user/name altera o nome e recusa nome vazio', async () => {
    const cookie = await loginAs(app, prisma, 'nome@test.com')

    const ok = await http().put('/user/name').set('Cookie', cookie).send({ name: '  Novo Nome  ' })
    expect(ok.status).toBe(200)
    expect((await prisma.user.findUnique({ where: { email: 'nome@test.com' } }))?.name).toBe('Novo Nome')

    const bad = await http().put('/user/name').set('Cookie', cookie).send({ name: '   ' })
    expect(bad.status).toBe(400)
  })

  it('PUT /user/password valida a senha atual', async () => {
    const cookie = await loginAs(app, prisma, 'senha@test.com')

    const wrong = await http()
      .put('/user/password')
      .set('Cookie', cookie)
      .send({ currentPassword: 'errada', newPassword: 'novaSenha1' })
    expect(wrong.status).toBe(401)
    expect(wrong.body.message).toBe('Senha atual incorreta')

    const short = await http()
      .put('/user/password')
      .set('Cookie', cookie)
      .send({ currentPassword: TEST_PASSWORD, newPassword: '123' })
    expect(short.status).toBe(400)

    const ok = await http()
      .put('/user/password')
      .set('Cookie', cookie)
      .send({ currentPassword: TEST_PASSWORD, newPassword: 'novaSenha1' })
    expect(ok.status).toBe(200)

    const login = await http().post('/auth/login').send({ email: 'senha@test.com', password: 'novaSenha1' })
    expect(login.status).toBe(200)
  })
})
