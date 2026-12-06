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

const createWorld = async (cookie: string[], name: string) =>
  (await http().post('/worlds').set('Cookie', cookie).send({ name }).expect(201)).body as { id: number }

async function createCharacter(cookie: string[], body: Record<string, unknown> = {}) {
  const rpgClass = await ensureClass(prisma)
  const res = await http().post('/characters').set('Cookie', cookie).send({ name: 'Iris', race: 'Humana', classId: rpgClass.id, ...body })
  return res
}

/** Mestre com dois mundos e uma mesa no primeiro; a jogadora já entrou. */
async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogadora@test.com')
  const terra = await createWorld(master, 'Terra em Queda')
  const artico = await createWorld(master, 'Ártico')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', worldId: terra.id }).expect(201)).body
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
  return { master, player, terra, artico, tableId: table.id as number }
}

describe('fichas de um mundo', () => {
  it('a jogadora põe a ficha num mundo seu ou de uma mesa onde joga, e filtra a lista por mundo', async () => {
    const { player, terra, artico } = await setup()
    // O Ártico é do Mestre, mas nenhuma mesa da jogadora é dele
    const bad = await createCharacter(player, { worldId: artico.id })
    expect(bad.status).toBe(400)
    expect(bad.body.message).toBe('Escolha um mundo seu ou de uma mesa onde você joga')

    const inWorld = (await createCharacter(player, { worldId: terra.id })).body.id as number
    const own = await createWorld(player, 'Meu mundo')
    const inOwn = (await createCharacter(player, { name: 'Rook', worldId: own.id })).body.id as number
    const noWorld = (await createCharacter(player, { name: 'Sem' })).body.id as number

    const detail = (await http().get(`/characters/${inWorld}`).set('Cookie', player).expect(200)).body
    expect(detail.world).toEqual({ id: terra.id, name: 'Terra em Queda' })

    const ids = async (query: string) => ((await http().get(`/characters?${query}`).set('Cookie', player).expect(200)).body.data as { id: number }[]).map((c) => c.id)
    expect(await ids(`worldId=${terra.id}`)).toEqual([inWorld])
    expect(await ids('worldId=0')).toEqual([noWorld])
    expect((await ids('')).sort()).toEqual([inWorld, inOwn, noWorld].sort())
    const list = (await http().get('/characters').set('Cookie', player)).body.data as { id: number; world: unknown }[]
    expect(list.find((c) => c.id === noWorld)!.world).toBeNull()
  })

  it('editar sem worldId mantém; null tira; excluir o mundo deixa a ficha sem mundo', async () => {
    const { master, player, terra } = await setup()
    const rpgClass = await ensureClass(prisma)
    const id = (await createCharacter(player, { worldId: terra.id })).body.id as number
    const put = (body: Record<string, unknown>) =>
      http().put(`/characters/${id}`).set('Cookie', player).send({ name: 'Iris', race: 'Humana', classId: rpgClass.id, ...body }).expect(200)
    const worldOf = async () => (await http().get(`/characters/${id}`).set('Cookie', player)).body.world

    await put({})
    expect(await worldOf()).toEqual({ id: terra.id, name: 'Terra em Queda' })
    await put({ worldId: null })
    expect(await worldOf()).toBeNull()
    await put({ worldId: terra.id })
    await http().delete(`/worlds/${terra.id}`).set('Cookie', master).expect(204)
    expect(await worldOf()).toBeNull()
  })

  it('a mesa de um mundo só aceita fichas desse mundo ou sem mundo', async () => {
    const { player, terra, tableId } = await setup()
    const own = await createWorld(player, 'Meu mundo')
    const fromOther = (await createCharacter(player, { worldId: own.id })).body.id as number
    const fromTerra = (await createCharacter(player, { name: 'Rook', worldId: terra.id })).body.id as number
    const free = (await createCharacter(player, { name: 'Sem' })).body.id as number

    const place = (characterId: number, x: number) => http().post(`/tables/${tableId}/tokens`).set('Cookie', player).send({ characterId, x, y: 0 })
    const res = await place(fromOther, 0).expect(400)
    expect(res.body.message).toBe('Este personagem é de outro mundo. A mesa só aceita fichas do mundo dela (ou sem mundo).')
    await place(fromTerra, 1).expect(201)
    await place(free, 2).expect(201)
  })
})

describe('criaturas de um mundo', () => {
  it('só um mundo do Mestre; a mesa só aceita as do mundo dela ou sem mundo', async () => {
    const { master, player, terra, artico, tableId } = await setup()
    const playerWorld = await createWorld(player, 'Da jogadora')
    const bad = await http().post('/creatures').set('Cookie', master).send({ name: 'Lobo', worldId: playerWorld.id }).expect(400)
    expect(bad.body.message).toBe('Escolha um mundo seu')

    const wolf = (await http().post('/creatures').set('Cookie', master).send({ name: 'Lobo', worldId: terra.id }).expect(201)).body
    expect(wolf.world).toEqual({ id: terra.id, name: 'Terra em Queda' })
    const bear = (await http().post('/creatures').set('Cookie', master).send({ name: 'Urso', worldId: artico.id }).expect(201)).body
    const rat = (await http().post('/creatures').set('Cookie', master).send({ name: 'Rato' }).expect(201)).body
    expect(rat.world).toBeNull()

    // Editar sem worldId mantém; null tira
    expect((await http().patch(`/creatures/${bear.id}`).set('Cookie', master).send({ maxHp: 40 }).expect(200)).body.world.id).toBe(artico.id)

    const place = (creatureId: number, x: number) => http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ creatureId, x, y: 0 })
    expect((await place(bear.id, 0).expect(400)).body.message).toBe('Esta criatura é de outro mundo. A mesa só aceita criaturas do mundo dela (ou sem mundo).')
    await place(wolf.id, 1).expect(201)
    await place(rat.id, 2).expect(201)

    expect((await http().patch(`/creatures/${bear.id}`).set('Cookie', master).send({ worldId: null }).expect(200)).body.world).toBeNull()
    await place(bear.id, 3).expect(201)
  })
})
