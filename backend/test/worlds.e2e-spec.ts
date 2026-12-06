import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, loginAs } from './helpers'

let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

async function createWorld(cookie: string[], body: Record<string, unknown> = {}) {
  const res = await http()
    .post('/worlds')
    .set('Cookie', cookie)
    .send({ name: 'Terra em Queda', description: 'Brasil, 1920', lore: '# Lugares\nA cidade de Vila Cinza.', ...body })
    .expect(201)
  return res.body as { id: number; name: string }
}

describe('mundos do Mestre', () => {
  it('cria, lista, edita e exclui; os mundos dos outros não aparecem', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const bia = await loginAs(app, prisma, 'bia@test.com')
    const world = await createWorld(ana)
    expect(world).toMatchObject({ name: 'Terra em Queda', isMine: true, canEdit: true, ownerName: null, tableCount: 0, tables: [] })
    await createWorld(ana, { name: 'Ártico' })
    await createWorld(bia, { name: 'Segredo da Bia' })

    const list = (await http().get('/worlds').set('Cookie', ana).expect(200)).body as { name: string }[]
    expect(list.map((w) => w.name)).toEqual(['Ártico', 'Terra em Queda'])

    const edited = (await http().patch(`/worlds/${world.id}`).set('Cookie', ana).send({ lore: 'Novo livro' }).expect(200)).body
    expect(edited).toMatchObject({ name: 'Terra em Queda', description: 'Brasil, 1920', lore: 'Novo livro' })

    // Quem não joga em nenhuma mesa do mundo nem sabe que ele existe
    await http().get(`/worlds/${world.id}`).set('Cookie', bia).expect(404)
    await http().patch(`/worlds/${world.id}`).set('Cookie', bia).send({ name: 'Meu' }).expect(404)

    await http().delete(`/worlds/${world.id}`).set('Cookie', ana).expect(204)
    await http().get(`/worlds/${world.id}`).set('Cookie', ana).expect(404)
  })

  it('valida o nome', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const res = await http().post('/worlds').set('Cookie', ana).send({ name: '   ' }).expect(400)
    expect(res.body.message).toBe('Dê um nome ao mundo')
  })
})

describe('mesa num mundo', () => {
  it('o Mestre põe a mesa num mundo dele; quem joga lê o livro, mas não edita', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const player = await loginAs(app, prisma, 'jogadora@test.com')
    const world = await createWorld(master)
    const othersWorld = await createWorld(player, { name: 'Da jogadora' })

    // Só um mundo do Mestre
    const bad = await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', worldId: othersWorld.id }).expect(400)
    expect(bad.body.message).toBe('Escolha um mundo seu')

    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', worldId: world.id }).expect(201)).body
    expect(table.world).toEqual({ id: world.id, name: 'Terra em Queda' })
    await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)

    const tables = (await http().get('/tables').set('Cookie', player).expect(200)).body
    expect(tables[0].world).toEqual({ id: world.id, name: 'Terra em Queda' })

    // A jogadora vê o mundo (com o livro) e a mesa dela nele
    const seen = (await http().get(`/worlds/${world.id}`).set('Cookie', player).expect(200)).body
    expect(seen).toMatchObject({ isMine: false, canEdit: false, ownerName: 'Test User', lore: '# Lugares\nA cidade de Vila Cinza.', tableCount: 1 })
    expect(seen.tables).toEqual([{ id: table.id, name: 'Mesa', role: 'JOGADOR', system: expect.objectContaining({ name: 'RPG Maker' }), memberCount: 2 }])
    const list = (await http().get('/worlds').set('Cookie', player).expect(200)).body as { name: string; isMine: boolean }[]
    expect(list.map((w) => [w.name, w.isMine])).toEqual([['Da jogadora', true], ['Terra em Queda', false]])
    await http().patch(`/worlds/${world.id}`).set('Cookie', player).send({ name: 'Meu' }).expect(403)
    await http().delete(`/worlds/${world.id}`).set('Cookie', player).expect(403)

    // Jogador não troca o mundo da mesa
    await http().patch(`/tables/${table.id}`).set('Cookie', player).send({ worldId: null }).expect(403)
  })

  it('trocar e tirar o mundo da mesa; excluir o mundo deixa a mesa sem mundo', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const first = await createWorld(master)
    const second = await createWorld(master, { name: 'Ártico' })
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body
    expect(table.world).toBeNull()

    const moved = (await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ worldId: second.id }).expect(200)).body
    expect(moved.world).toEqual({ id: second.id, name: 'Ártico' })
    // Editar só o nome mantém o mundo
    expect((await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ name: 'Mesa 2' }).expect(200)).body.world.id).toBe(second.id)
    const out = (await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ worldId: null }).expect(200)).body
    expect(out.world).toBeNull()

    await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ worldId: first.id }).expect(200)
    await http().delete(`/worlds/${first.id}`).set('Cookie', master).expect(204)
    expect((await http().get(`/tables/${table.id}`).set('Cookie', master).expect(200)).body.world).toBeNull()
  })
})
