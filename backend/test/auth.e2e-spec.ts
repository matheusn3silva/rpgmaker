import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import { hashEmailToken } from '../src/common/security/email-token'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, createTestUser, TEST_PASSWORD } from './helpers'

let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

describe('POST /auth/register', () => {
  it('cria usuário não verificado com token de verificação', async () => {
    const res = await http()
      .post('/auth/register')
      .send({ name: 'Novo Usuário', email: 'novo@test.com', password: 'senha123' })

    expect(res.status).toBe(201)
    expect(res.body.message).toContain('Verifique seu email')

    const user = await prisma.user.findUnique({ where: { email: 'novo@test.com' } })
    expect(user?.verified).toBe(false)
    expect(user?.verificationToken).toBeTruthy()
    expect(user?.password).not.toBe('senha123') // gravada com hash
  })

  it('retorna 400 quando faltam campos obrigatórios', async () => {
    const res = await http().post('/auth/register').send({ email: 'incompleto@test.com' })
    expect(res.status).toBe(400)
    expect(typeof res.body.message).toBe('string')
  })

  it('retorna 400 para e-mail já cadastrado', async () => {
    await createTestUser(prisma, { email: 'repetido@test.com' })

    const res = await http()
      .post('/auth/register')
      .send({ name: 'Outro', email: 'repetido@test.com', password: 'senha123' })

    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Este e-mail já está em uso.')
  })

  it('exige senha com no mínimo 6 caracteres', async () => {
    const res = await http()
      .post('/auth/register')
      .send({ name: 'Curta', email: 'curta@test.com', password: '123' })

    expect(res.status).toBe(400)
    expect(res.body.message).toBe('A senha deve ter no mínimo 6 caracteres')
  })
})

describe('POST /auth/login', () => {
  it('faz login com credenciais válidas e define o cookie HttpOnly', async () => {
    await createTestUser(prisma, { email: 'valido@test.com' })

    const res = await http().post('/auth/login').send({ email: 'valido@test.com', password: TEST_PASSWORD })

    expect(res.status).toBe(200)
    expect(res.body.message).toBe('Login realizado com sucesso')
    const cookie = String(res.headers['set-cookie'])
    expect(cookie).toContain('token=')
    expect(cookie).toContain('HttpOnly')
    // Sessão de 12h (cookie e JWT)
    expect(cookie).toContain('Max-Age=43200')
  })

  it('retorna 403 com código para e-mail não verificado (senha correta)', async () => {
    await createTestUser(prisma, { email: 'naoverificado@test.com', verified: false })

    const res = await http()
      .post('/auth/login')
      .send({ email: 'naoverificado@test.com', password: TEST_PASSWORD })

    expect(res.status).toBe(403)
    expect(res.body).toEqual({ message: 'Email não verificado.', code: 'EMAIL_NOT_VERIFIED' })
  })

  it('mesma resposta para usuário inexistente e senha errada (não revela contas)', async () => {
    await createTestUser(prisma, { email: 'existe@test.com', verified: false })

    const missing = await http().post('/auth/login').send({ email: 'ninguem@test.com', password: 'x' })
    const wrong = await http().post('/auth/login').send({ email: 'existe@test.com', password: 'errada' })

    expect(missing.status).toBe(401)
    expect(wrong.status).toBe(401)
    expect(missing.body).toEqual(wrong.body)
  })
})

describe('GET /auth/me e POST /auth/logout', () => {
  it('retorna 401 sem cookie', async () => {
    const res = await http().get('/auth/me')
    expect(res.status).toBe(401)
    expect(res.body.message).toBe('Não autenticado')
  })

  it('retorna 401 com token inválido', async () => {
    const res = await http().get('/auth/me').set('Cookie', 'token=abc')
    expect(res.status).toBe(401)
    expect(res.body.message).toBe('Token inválido')
  })

  it('retorna os dados do usuário autenticado', async () => {
    await createTestUser(prisma, { email: 'logado@test.com', name: 'Logado' })
    const login = await http().post('/auth/login').send({ email: 'logado@test.com', password: TEST_PASSWORD })

    const res = await http().get('/auth/me').set('Cookie', login.headers['set-cookie'])

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ email: 'logado@test.com', name: 'Logado' })
    expect(res.body.password).toBeUndefined()
  })

  it('logout apaga o cookie', async () => {
    const res = await http().post('/auth/logout')
    expect(res.status).toBe(200)
    expect(String(res.headers['set-cookie'])).toMatch(/token=;/)
  })
})

describe('Verificação de e-mail', () => {
  it('verifica com token válido', async () => {
    await createTestUser(prisma, { email: 'v@test.com', verified: false, verificationToken: hashEmailToken('tok') })

    const res = await http().get('/auth/verify-email?token=tok')

    expect(res.status).toBe(200)
    const user = await prisma.user.findUnique({ where: { email: 'v@test.com' } })
    expect(user?.verified).toBe(true)
    expect(user?.verificationToken).toBeNull()
  })

  it('retorna 400 para token inválido ou ausente', async () => {
    expect((await http().get('/auth/verify-email?token=nada')).status).toBe(400)
    expect((await http().get('/auth/verify-email')).status).toBe(400)
  })

  it('resend-verification responde e gera token para usuário pendente', async () => {
    await createTestUser(prisma, { email: 'pendente@test.com', verified: false })

    const res = await http().post('/auth/resend-verification').send({ email: 'pendente@test.com' })

    expect(res.status).toBe(200)
    expect(res.body.message).toBe('Se o email existir, enviaremos a confirmação.')
    const user = await prisma.user.findUnique({ where: { email: 'pendente@test.com' } })
    expect(user?.verificationToken).toBeTruthy()
  })

  it('o banco guarda só o hash: o próprio valor salvo não funciona como link', async () => {
    await createTestUser(prisma, { email: 'hash@test.com', verified: false, verificationToken: hashEmailToken('segredo') })
    expect((await http().get(`/auth/verify-email?token=${hashEmailToken('segredo')}`)).status).toBe(400)
    expect((await http().get('/auth/verify-email?token=segredo')).status).toBe(200)
  })

  it('resend-verification usa resposta genérica para e-mail inexistente', async () => {
    const res = await http().post('/auth/resend-verification').send({ email: 'ninguem@test.com' })
    expect(res.status).toBe(200)
    expect(res.body.message).toBe('Se o email existir, enviaremos a confirmação.')
  })
})

describe('Redefinição de senha', () => {
  it('forgot-password gera token válido por 30 minutos', async () => {
    await createTestUser(prisma, { email: 'esqueci@test.com' })
    const before = Date.now()

    const res = await http().post('/auth/forgot-password').send({ email: 'esqueci@test.com' })
    expect(res.status).toBe(200)

    const user = await prisma.user.findUnique({ where: { email: 'esqueci@test.com' } })
    const ttlMinutes = (user!.resetPasswordExpires!.getTime() - before) / 60000
    expect(user?.resetPasswordToken).toBeTruthy()
    expect(ttlMinutes).toBeGreaterThan(29)
    expect(ttlMinutes).toBeLessThanOrEqual(30.1)
  })

  it('forgot-password responde igual para e-mail inexistente', async () => {
    const res = await http().post('/auth/forgot-password').send({ email: 'ninguem@test.com' })
    expect(res.status).toBe(200)
    expect(res.body.message).toBe('Se o email existir, enviaremos instruções.')
  })

  it('reset-password aceita token válido e troca a senha', async () => {
    await createTestUser(prisma, {
      email: 'reset@test.com',
      resetPasswordToken: hashEmailToken('token-valido'),
      resetPasswordExpires: new Date(Date.now() + 10 * 60 * 1000),
    })

    const res = await http().post('/auth/reset-password').send({ token: 'token-valido', password: 'novaSenha123' })
    expect(res.status).toBe(200)

    const login = await http().post('/auth/login').send({ email: 'reset@test.com', password: 'novaSenha123' })
    expect(login.status).toBe(200)

    const user = await prisma.user.findUnique({ where: { email: 'reset@test.com' } })
    expect(user?.resetPasswordToken).toBeNull()
  })

  it('reset-password recusa token expirado', async () => {
    await createTestUser(prisma, {
      email: 'expirado@test.com',
      resetPasswordToken: hashEmailToken('token-expirado'),
      resetPasswordExpires: new Date(Date.now() - 60 * 1000),
    })

    const res = await http().post('/auth/reset-password').send({ token: 'token-expirado', password: 'novaSenha123' })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Token inválido ou expirado.')
  })
})

describe('Login com Google', () => {
  it('responde 503 quando não está configurado', async () => {
    const res = await http().get('/auth/google')
    expect(res.status).toBe(503)
    expect(res.body.message).toBe('Login com Google não configurado')
  })
})

describe('E-mail sem diferença de maiúsculas', () => {
  it('cadastro salva em minúsculas e recusa o mesmo e-mail em outra caixa', async () => {
    await http().post('/auth/register').send({ name: 'Ana', email: ' Ana@Teste.COM ', password: 'senha123' }).expect(201)
    expect(await prisma.user.findUnique({ where: { email: 'ana@teste.com' } })).not.toBeNull()

    const dup = await http().post('/auth/register').send({ name: 'Ana 2', email: 'ANA@teste.com', password: 'senha123' })
    expect(dup.status).toBe(400)
    expect(dup.body.message).toBe('Este e-mail já está em uso.')
  })

  it('login aceita o e-mail em qualquer caixa', async () => {
    await createTestUser(prisma, { email: 'bia@test.com' })
    await http().post('/auth/login').send({ email: 'Bia@TEST.com', password: TEST_PASSWORD }).expect(200)
  })

  it('conta antiga que ficou com maiúsculas (conflito na migration) continua entrando', async () => {
    await createTestUser(prisma, { email: 'Legado@Test.com' })
    await http().post('/auth/login').send({ email: 'legado@test.com', password: TEST_PASSWORD }).expect(200)
    const dup = await http().post('/auth/register').send({ name: 'Outro', email: 'legado@test.com', password: 'senha123' })
    expect(dup.status).toBe(400)
  })
})
