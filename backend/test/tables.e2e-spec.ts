import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, ensureClass, loginAs } from './helpers'

let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

async function createTable(cookie: string[], body: Record<string, unknown> = { name: 'A Queda de Vael' }) {
  const res = await http().post('/tables').set('Cookie', cookie).send(body)
  expect(res.status).toBe(201)
  return res.body as { id: number; inviteCode: string }
}

/** Mestre com uma mesa + um jogador que já entrou por convite. */
async function tableWithPlayer() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const table = await createTable(master)
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
  return { master, player, table }
}

async function createCharacter(cookie: string[], name = 'Iris') {
  const rpgClass = await ensureClass(prisma)
  const res = await http().post('/characters').set('Cookie', cookie).send({ name, race: 'Humana', classId: rpgClass.id })
  expect(res.status).toBe(201)
  return res.body.id as number
}

describe('POST /tables', () => {
  it('cria a mesa com quem criou como Mestre e devolve o convite', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const res = await http().post('/tables').set('Cookie', cookie).send({ name: '  A Queda  ', description: 'Campanha' })

    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ name: 'A Queda', description: 'Campanha', myRole: 'MESTRE' })
    expect(res.body.inviteCode).toMatch(/^[A-Z0-9]{8}$/)
    expect(res.body.members).toHaveLength(1)
    expect(res.body.members[0]).toMatchObject({ role: 'MESTRE', isMe: true, character: null })
  })

  it('exige nome', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const res = await http().post('/tables').set('Cookie', cookie).send({ name: '' })
    expect(res.status).toBe(400)
  })

  it('exige login', async () => {
    await http().post('/tables').send({ name: 'X' }).expect(401)
  })
})

describe('GET /tables', () => {
  it('lista só as mesas do usuário, com papel e número de membros', async () => {
    const { master, player, table } = await tableWithPlayer()
    const outsider = await loginAs(app, prisma, 'fora@test.com')

    const mine = await http().get('/tables').set('Cookie', player).expect(200)
    expect(mine.body).toEqual([expect.objectContaining({ id: table.id, role: 'JOGADOR', memberCount: 2 })])

    const masters = await http().get('/tables').set('Cookie', master).expect(200)
    expect(masters.body[0]).toMatchObject({ role: 'MESTRE' })

    const none = await http().get('/tables').set('Cookie', outsider).expect(200)
    expect(none.body).toEqual([])
  })
})

describe('POST /tables/join', () => {
  it('aceita o código em minúsculas e com hífen, e é idempotente', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const player = await loginAs(app, prisma, 'jogador@test.com')
    const table = await createTable(master)
    const messy = `${table.inviteCode.slice(0, 4)}-${table.inviteCode.slice(4)}`.toLowerCase()

    const first = await http().post('/tables/join').set('Cookie', player).send({ code: messy })
    expect(first.status).toBe(200)
    expect(first.body).toEqual({ id: table.id })
    await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)

    expect(await prisma.tableMember.count({ where: { tableId: table.id } })).toBe(2)
  })

  it('o Mestre que usa o próprio convite continua Mestre', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const table = await createTable(master)
    await http().post('/tables/join').set('Cookie', master).send({ code: table.inviteCode }).expect(200)

    const res = await http().get(`/tables/${table.id}`).set('Cookie', master).expect(200)
    expect(res.body.myRole).toBe('MESTRE')
  })

  it('código inexistente → 404', async () => {
    const player = await loginAs(app, prisma, 'jogador@test.com')
    const res = await http().post('/tables/join').set('Cookie', player).send({ code: 'ZZZZZZZZ' })
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('Convite inválido ou expirado')
  })
})

describe('GET /tables/:id', () => {
  it('jogador vê os membros mas não o código de convite', async () => {
    const { player, table } = await tableWithPlayer()
    const res = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)

    expect(res.body.myRole).toBe('JOGADOR')
    expect(res.body.inviteCode).toBeNull()
    expect(res.body.members.map((m: { role: string }) => m.role)).toEqual(['MESTRE', 'JOGADOR'])
  })

  it('quem não é membro recebe 404 (não revela a mesa)', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const outsider = await loginAs(app, prisma, 'fora@test.com')
    const table = await createTable(master)

    const res = await http().get(`/tables/${table.id}`).set('Cookie', outsider)
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('Mesa não encontrada')
  })
})

describe('ações só do Mestre', () => {
  it('jogador não edita, não exclui, não troca o convite nem remove ninguém (403)', async () => {
    const { player, table } = await tableWithPlayer()
    const master = await prisma.user.findUniqueOrThrow({ where: { email: 'mestre@test.com' } })

    await http().patch(`/tables/${table.id}`).set('Cookie', player).send({ name: 'Minha' }).expect(403)
    await http().delete(`/tables/${table.id}`).set('Cookie', player).expect(403)
    await http().post(`/tables/${table.id}/invite-code`).set('Cookie', player).expect(403)
    await http().delete(`/tables/${table.id}/members/${master.id}`).set('Cookie', player).expect(403)
  })

  it('Mestre renomeia a mesa', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const table = await createTable(master)
    const res = await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ name: 'Novo nome' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ name: 'Novo nome', description: null })
  })

  it('trocar o convite invalida o código antigo, mas quem já entrou continua', async () => {
    const { master, player, table } = await tableWithPlayer()
    const res = await http().post(`/tables/${table.id}/invite-code`).set('Cookie', master).expect(200)
    expect(res.body.inviteCode).not.toBe(table.inviteCode)

    const late = await loginAs(app, prisma, 'atrasado@test.com')
    await http().post('/tables/join').set('Cookie', late).send({ code: table.inviteCode }).expect(404)
    await http().post('/tables/join').set('Cookie', late).send({ code: res.body.inviteCode }).expect(200)
    await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
  })

  it('Mestre remove um jogador, mas não a si mesmo', async () => {
    const { master, player, table } = await tableWithPlayer()
    const [me, them] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { email: 'mestre@test.com' } }),
      prisma.user.findUniqueOrThrow({ where: { email: 'jogador@test.com' } }),
    ])

    await http().delete(`/tables/${table.id}/members/${me.id}`).set('Cookie', master).expect(400)
    const res = await http().delete(`/tables/${table.id}/members/${them.id}`).set('Cookie', master).expect(200)
    expect(res.body.members).toHaveLength(1)
    await http().get(`/tables/${table.id}`).set('Cookie', player).expect(404)
    await http().delete(`/tables/${table.id}/members/${them.id}`).set('Cookie', master).expect(404)
  })

  it('excluir a mesa remove os membros junto', async () => {
    const { master, table } = await tableWithPlayer()
    await http().delete(`/tables/${table.id}`).set('Cookie', master).expect(204)
    expect(await prisma.tableMember.count({ where: { tableId: table.id } })).toBe(0)
  })
})

describe('PUT /tables/:id/character', () => {
  it('jogador leva um personagem seu; null tira o personagem', async () => {
    const { player, table } = await tableWithPlayer()
    const characterId = await createCharacter(player)

    const res = await http().put(`/tables/${table.id}/character`).set('Cookie', player).send({ characterId })
    expect(res.status).toBe(200)
    const me = res.body.members.find((m: { isMe: boolean }) => m.isMe)
    expect(me.character).toMatchObject({ id: characterId, name: 'Iris', class: { archetype: 'ASHEN' } })
    expect(me.character.status).toMatchObject({ vitality: 20 })

    const cleared = await http().put(`/tables/${table.id}/character`).set('Cookie', player).send({ characterId: null })
    expect(cleared.body.members.find((m: { isMe: boolean }) => m.isMe).character).toBeNull()
  })

  it('não aceita personagem de outra pessoa', async () => {
    const { master, player, table } = await tableWithPlayer()
    const othersCharacter = await createCharacter(master, 'Do Mestre')

    const res = await http().put(`/tables/${table.id}/character`).set('Cookie', player).send({ characterId: othersCharacter })
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('Personagem não encontrado')
  })

  it('excluir o personagem deixa o membro sem personagem', async () => {
    const { player, table } = await tableWithPlayer()
    const characterId = await createCharacter(player)
    await http().put(`/tables/${table.id}/character`).set('Cookie', player).send({ characterId }).expect(200)
    await http().delete(`/characters/${characterId}`).set('Cookie', player).expect(200)

    const res = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
    expect(res.body.members.find((m: { isMe: boolean }) => m.isMe).character).toBeNull()
  })
})

describe('POST /tables/:id/leave', () => {
  it('jogador sai; Mestre não pode sair', async () => {
    const { master, player, table } = await tableWithPlayer()
    await http().post(`/tables/${table.id}/leave`).set('Cookie', master).expect(400)
    await http().post(`/tables/${table.id}/leave`).set('Cookie', player).expect(204)
    await http().get(`/tables/${table.id}`).set('Cookie', player).expect(404)
  })
})
