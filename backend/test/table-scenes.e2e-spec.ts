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

/** Mesa com o Mestre e uma jogadora com a peça da Iris na cena 1. */
async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogadora@test.com')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
  const rpgClass = await ensureClass(prisma)
  const character = (await http().post('/characters').set('Cookie', player).send({ name: 'Iris', race: 'Humana', classId: rpgClass.id }).expect(201)).body
  const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ characterId: character.id, x: 2, y: 2 }).expect(201)).body
  const playerId = await idOf('jogadora@test.com')
  return { master, player, playerId, tableId: table.id as number, firstSceneId: table.board.sceneId as number, characterId: character.id as number, tokenId: token.id as number }
}

const idOf = async (email: string) => (await prisma.user.findUniqueOrThrow({ where: { email }, select: { id: true } })).id

const get = (cookie: string[], tableId: number) => http().get(`/tables/${tableId}`).set('Cookie', cookie).expect(200)

describe('cenas da mesa', () => {
  it('mesa nova tem a "Cena 1" principal com todos; a lista de cenas só vai para o Mestre', async () => {
    const { master, player, tableId, firstSceneId, playerId } = await setup()
    expect((await get(master, tableId)).body.scenes).toEqual([{ id: firstSceneId, name: 'Cena 1', active: true, tokenCount: 1, playerIds: [playerId] }])
    expect((await get(player, tableId)).body.scenes).toEqual([])
    await http().get(`/tables/${tableId}/scenes`).set('Cookie', player).expect(403)
  })

  it('o Mestre prepara outra cena sem os jogadores verem', async () => {
    const { master, player, tableId } = await setup()
    const scene = (await http().post(`/tables/${tableId}/scenes`).set('Cookie', master).send({ name: 'Cripta' }).expect(201)).body
    expect(scene).toMatchObject({ name: 'Cripta', active: false, playerIds: [] })

    await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Lobo', x: 0, y: 0, sceneId: scene.id }).expect(201)
    await http().post(`/tables/${tableId}/drawings`).set('Cookie', master).send({ shape: 'line', color: '#ff0000', width: 0.1, points: [0, 0, 1, 1], sceneId: scene.id }).expect(201)

    const prepared = (await http().get(`/tables/${tableId}/scenes/${scene.id}/board`).set('Cookie', master).expect(200)).body
    expect(prepared.tokens.map((t: { name: string }) => t.name)).toEqual(['Lobo'])
    expect(prepared.drawings).toHaveLength(1)

    const seen = (await get(player, tableId)).body.board
    expect(seen.tokens.map((t: { name: string }) => t.name)).toEqual(['Iris'])
    expect(seen.drawings).toEqual([])

    // O jogador não mexe em cenas em que não está
    await http().get(`/tables/${tableId}/scenes/${scene.id}/board`).set('Cookie', player).expect(403)
    await http().post(`/tables/${tableId}/drawings`).set('Cookie', player).send({ shape: 'line', color: '#ff0000', width: 0.1, points: [0, 0, 1, 1], sceneId: scene.id }).expect(403)
  })

  it('"Mostrar a todos" leva todos os jogadores, mas cada cena fica com as suas peças', async () => {
    const { master, player, tableId, firstSceneId, playerId, characterId, tokenId } = await setup()
    const scene = (await http().post(`/tables/${tableId}/scenes`).set('Cookie', master).send({}).expect(201)).body
    expect(scene.name).toBe('Cena 2')
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Lobo', x: 2, y: 2, sceneId: scene.id }).expect(201)

    const scenes = (await http().post(`/tables/${tableId}/scenes/${scene.id}/activate`).set('Cookie', master).expect(200)).body
    expect(scenes.find((s: { active: boolean }) => s.active)).toMatchObject({ id: scene.id, playerIds: [playerId] })

    const board = (await get(player, tableId)).body.board
    expect(board.sceneId).toBe(scene.id)
    expect(board.tokens.map((t: { name: string }) => t.name)).toEqual(['Lobo']) // a Iris ficou na Cena 1

    const old = (await http().get(`/tables/${tableId}/scenes/${firstSceneId}/board`).set('Cookie', master).expect(200)).body
    expect(old.tokens.map((t: { name: string }) => t.name)).toEqual(['Iris'])

    // A jogadora não controla a peça que ficou na outra cena…
    await http().patch(`/tables/${tableId}/tokens/${tokenId}`).set('Cookie', player).send({ x: 5, y: 5 }).expect(404)
    // …mas colocar o personagem traz a mesma peça (com a Vida dela) para a cena em que está
    const moved = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', player).send({ characterId, x: 1, y: 1 }).expect(201)).body
    expect(moved).toMatchObject({ id: tokenId, sceneId: scene.id, x: 1, y: 1 })
  })

  it('o Mestre leva só alguns jogadores para outra cena; cada um vê a sua', async () => {
    const { master, player, tableId, firstSceneId, playerId } = await setup()
    const other = await loginAs(app, prisma, 'outro@test.com')
    const code = (await get(master, tableId)).body.inviteCode
    await http().post('/tables/join').set('Cookie', other).send({ code }).expect(200)
    const otherId = await idOf('outro@test.com')

    const scene = (await http().post(`/tables/${tableId}/scenes`).set('Cookie', master).send({ name: 'Cripta' }).expect(201)).body
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Lobo', x: 0, y: 0, sceneId: scene.id }).expect(201)

    const url = `/tables/${tableId}/scenes/${scene.id}/players`
    await http().post(url).set('Cookie', player).send({ userIds: [playerId] }).expect(403)
    await http().post(url).set('Cookie', master).send({ userIds: [] }).expect(400)
    const masterId = await idOf('mestre@test.com')
    await http().post(url).set('Cookie', master).send({ userIds: [masterId] }).expect(400) // o Mestre vê todas

    const scenes = (await http().post(url).set('Cookie', master).send({ userIds: [playerId] }).expect(200)).body
    expect(scenes).toEqual([
      expect.objectContaining({ id: firstSceneId, active: true, playerIds: [otherId] }),
      expect.objectContaining({ id: scene.id, active: false, playerIds: [playerId] }),
    ])

    const mine = (await get(player, tableId)).body.board
    expect(mine.sceneId).toBe(scene.id)
    expect(mine.tokens.map((t: { name: string }) => t.name)).toEqual(['Lobo'])
    expect((await get(other, tableId)).body.board.sceneId).toBe(firstSceneId)
    // O Mestre continua abrindo a principal
    expect((await get(master, tableId)).body.board.sceneId).toBe(firstSceneId)

    // A jogadora agora desenha na cena dela, e não na principal
    await http().post(`/tables/${tableId}/drawings`).set('Cookie', player).send({ shape: 'line', color: '#ff0000', width: 0.1, points: [0, 0, 1, 1] }).expect(201)
    await http().post(`/tables/${tableId}/drawings`).set('Cookie', player).send({ shape: 'line', color: '#ff0000', width: 0.1, points: [0, 0, 1, 1], sceneId: firstSceneId }).expect(403)

    // Levar de volta para a principal guarda "nenhuma" (segue a principal quando ela mudar)
    await http().post(`/tables/${tableId}/scenes/${firstSceneId}/players`).set('Cookie', master).send({ userIds: [playerId] }).expect(200)
    expect((await prisma.tableMember.findFirst({ where: { tableId, userId: playerId } }))!.sceneId).toBeNull()
  })

  it('renomear e apagar; a principal não pode ser apagada e quem estava na apagada volta para ela', async () => {
    const { master, player, tableId, firstSceneId, playerId } = await setup()
    const scene = (await http().post(`/tables/${tableId}/scenes`).set('Cookie', master).send({ name: 'Rascunho' }).expect(201)).body
    const renamed = (await http().patch(`/tables/${tableId}/scenes/${scene.id}`).set('Cookie', master).send({ name: ' Ponte ' }).expect(200)).body
    expect(renamed.map((s: { name: string }) => s.name)).toEqual(['Cena 1', 'Ponte'])
    await http().post(`/tables/${tableId}/scenes/${scene.id}/players`).set('Cookie', master).send({ userIds: [playerId] }).expect(200)

    await http().delete(`/tables/${tableId}/scenes/${firstSceneId}`).set('Cookie', master).expect(409)
    await http().delete(`/tables/${tableId}/scenes/${scene.id}`).set('Cookie', player).expect(403)
    await http().delete(`/tables/${tableId}/scenes/${scene.id}`).set('Cookie', master).expect(204)
    expect((await get(master, tableId)).body.scenes).toEqual([expect.objectContaining({ id: firstSceneId, playerIds: [playerId] })])
    expect((await get(player, tableId)).body.board.sceneId).toBe(firstSceneId)
  })

  it('cena de outra mesa: 404', async () => {
    const { master, tableId } = await setup()
    const other = (await http().post('/tables').set('Cookie', master).send({ name: 'Outra' }).expect(201)).body
    await http().get(`/tables/${tableId}/scenes/${other.board.sceneId}/board`).set('Cookie', master).expect(404)
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Lobo', x: 0, y: 0, sceneId: other.board.sceneId }).expect(404)
  })
})

describe('névoa de guerra', () => {
  it('o Mestre liga, revela e cobre tudo; todos recebem a névoa da cena ativa', async () => {
    const { master, player, tableId, firstSceneId } = await setup()
    const url = `/tables/${tableId}/scenes/${firstSceneId}/fog`

    await http().patch(url).set('Cookie', player).send({ enabled: true }).expect(403)
    await http().patch(url).set('Cookie', master).send({ enabled: true }).expect(200)
    const revealed = (await http().patch(url).set('Cookie', master).send({ rect: { x: 4, y: 4, w: -3, h: -3, reveal: true } }).expect(200)).body
    expect(revealed.fog).toEqual({ enabled: true, rects: [{ x: 1, y: 1, w: 3, h: 3, reveal: true }], version: 0 })

    expect((await get(player, tableId)).body.board.fog).toEqual(revealed.fog)

    const reset = (await http().patch(url).set('Cookie', master).send({ reset: true }).expect(200)).body
    expect(reset.fog).toEqual({ enabled: true, rects: [], version: 1 })
  })

  it('retângulo inválido: 400', async () => {
    const { master, tableId, firstSceneId } = await setup()
    await http().patch(`/tables/${tableId}/scenes/${firstSceneId}/fog`).set('Cookie', master).send({ rect: { x: 'a', y: 0, w: 1, h: 1, reveal: true } }).expect(400)
  })

  it('pincel redondo: revela um traço; pontos e raio são conferidos', async () => {
    const { master, player, tableId, firstSceneId } = await setup()
    const url = `/tables/${tableId}/scenes/${firstSceneId}/fog`
    const brush = { points: [1.234, 2, 4, 2], r: 1.5, reveal: true }
    await http().patch(url).set('Cookie', player).send({ brush }).expect(403)
    const saved = (await http().patch(url).set('Cookie', master).send({ enabled: true, brush }).expect(200)).body
    expect(saved.fog.rects).toEqual([{ shape: 'brush', points: [1.23, 2, 4, 2], r: 1.5, reveal: true }])
    expect((await get(player, tableId)).body.board.fog).toEqual(saved.fog)

    await http().patch(url).set('Cookie', master).send({ brush: { points: [], r: 1, reveal: true } }).expect(400)
    await http().patch(url).set('Cookie', master).send({ brush: { points: [1, 'x'], r: 1, reveal: true } }).expect(400)
    await http().patch(url).set('Cookie', master).send({ brush: { points: [1, 1], r: 50, reveal: true } }).expect(400)
  })
})

describe('obstáculos e penumbra', () => {
  it('o Mestre põe e tira paredes; todos recebem as paredes da cena ativa', async () => {
    const { master, player, tableId, firstSceneId } = await setup()
    const url = `/tables/${tableId}/scenes/${firstSceneId}/walls`
    const wall = { x1: 0.1, y1: 0, x2: 4.2, y2: 0 }
    await http().post(url).set('Cookie', player).send({ walls: [wall] }).expect(403)
    await http().post(url).set('Cookie', master).send({ walls: [] }).expect(400)
    await http().post(url).set('Cookie', master).send({ walls: [{ x1: 'a', y1: 0, x2: 1, y2: 0 }] }).expect(400)

    const saved = (await http().post(url).set('Cookie', master).send({ walls: [wall, { x1: 4, y1: 0, x2: 4, y2: 3 }] }).expect(200)).body
    expect(saved.walls).toEqual([expect.objectContaining({ x1: 0, y1: 0, x2: 4, y2: 0 }), expect.objectContaining({ x1: 4, y1: 0, x2: 4, y2: 3 })])
    expect((await get(player, tableId)).body.board.walls).toEqual(saved.walls)

    const id = saved.walls[0].id as string
    await http().delete(`${url}/${id}`).set('Cookie', player).expect(403)
    expect((await http().delete(`${url}/${id}`).set('Cookie', master).expect(200)).body.walls).toHaveLength(1)
    await http().delete(`${url}/${id}`).set('Cookie', master).expect(404)
    expect((await http().delete(url).set('Cookie', master).expect(200)).body.walls).toEqual([])
  })

  it('cada um guarda o que já viu; "Cobrir tudo" faz todos esquecerem', async () => {
    const { master, player, tableId, firstSceneId } = await setup()
    const url = `/tables/${tableId}/scenes/${firstSceneId}/explored`
    const board = async (cookie: string[]) => (await get(cookie, tableId)).body.board
    expect((await board(player)).fog.version).toBe(0)

    await http().post(url).set('Cookie', player).send({ version: 0, spans: [0, 0, 2] }).expect(204)
    await http().post(url).set('Cookie', player).send({ version: 0, spans: [0, 3, 4, 1, 0, 0] }).expect(204)
    expect((await board(player)).explored).toEqual([0, 0, 4, 1, 0, 0])
    expect((await board(master)).explored).toEqual([])
    await http().post(url).set('Cookie', player).send({ version: 0, spans: [0.5, 1, 2] }).expect(400)

    // O Mestre cobre tudo: outra versão; aviso atrasado da versão antiga não é guardado
    const reset = (await http().patch(`/tables/${tableId}/scenes/${firstSceneId}/fog`).set('Cookie', master).send({ reset: true }).expect(200)).body
    expect(reset.fog.version).toBe(1)
    await http().post(url).set('Cookie', player).send({ version: 0, spans: [5, 5, 5] }).expect(204)
    expect((await board(player)).explored).toEqual([])
  })

  it('cena em preparo: o jogador nem sabe que existe', async () => {
    const { master, player, tableId } = await setup()
    const scene = (await http().post(`/tables/${tableId}/scenes`).set('Cookie', master).send({ name: 'Cripta' }).expect(201)).body
    await http().post(`/tables/${tableId}/scenes/${scene.id}/explored`).set('Cookie', player).send({ version: 0, spans: [0, 0, 0] }).expect(404)
    await http().post(`/tables/${tableId}/scenes/${scene.id}/walls`).set('Cookie', master).send({ walls: [{ x1: 0, y1: 0, x2: 1, y2: 0 }] }).expect(200)
  })
})

describe('visão das peças', () => {
  it('só o Mestre define o raio de visão; vazio volta a "sem visão própria"; a cópia leva junto', async () => {
    const { master, player, tableId, tokenId } = await setup()
    const url = `/tables/${tableId}/tokens/${tokenId}`
    await http().patch(url).set('Cookie', player).send({ vision: 6 }).expect(403)
    await http().patch(url).set('Cookie', master).send({ vision: 99 }).expect(400)
    expect((await http().patch(url).set('Cookie', master).send({ vision: 6 }).expect(200)).body.vision).toBe(6)

    const copy = (await http().post(`${url}/copy`).set('Cookie', player).expect(201)).body
    expect(copy.vision).toBe(6)
    expect((await get(player, tableId)).body.board.tokens.find((t: { id: number }) => t.id === tokenId).vision).toBe(6)

    expect((await http().patch(url).set('Cookie', master).send({ vision: null }).expect(200)).body.vision).toBeNull()
  })
})
