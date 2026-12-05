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

/** Mesa com o Mestre e dois jogadores (Ana e Beto). */
async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const ana = await loginAs(app, prisma, 'ana@test.com')
  const beto = await loginAs(app, prisma, 'beto@test.com')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body
  for (const p of [ana, beto]) await http().post('/tables/join').set('Cookie', p).send({ code: table.inviteCode }).expect(200)
  const anaId = (await prisma.user.findUniqueOrThrow({ where: { email: 'ana@test.com' } })).id
  return { master, ana, beto, anaId, tableId: table.id as number }
}

const list = (cookie: string[], tableId: number) => http().get(`/tables/${tableId}/contents`).set('Cookie', cookie).expect(200)

describe('conteúdos da mesa', () => {
  it('nasce escondido: só o Mestre vê; revelar para todos mostra a todos', async () => {
    const { master, ana, tableId } = await setup()
    const created = await http().post(`/tables/${tableId}/contents`).set('Cookie', master).send({ title: ' Carta do Duque ', body: '**Venha só.**' }).expect(201)
    expect(created.body).toMatchObject({ title: 'Carta do Duque', visibility: 'ESCONDIDO', revealedAt: null })

    expect((await list(master, tableId)).body).toHaveLength(1)
    expect((await list(ana, tableId)).body).toEqual([])

    await http().patch(`/tables/${tableId}/contents/${created.body.id}`).set('Cookie', master).send({ visibility: 'TODOS' }).expect(200)
    const seen = (await list(ana, tableId)).body
    expect(seen).toHaveLength(1)
    expect(seen[0]).toMatchObject({ title: 'Carta do Duque', body: '**Venha só.**', visibility: null, sharedWith: [] })
    expect(seen[0].revealedAt).toBeTruthy()
  })

  it('jogadores escolhidos: só eles veem; a lista precisa de ao menos um jogador', async () => {
    const { master, ana, beto, anaId, tableId } = await setup()
    const id = (await http().post(`/tables/${tableId}/contents`).set('Cookie', master).send({ title: 'Segredo' }).expect(201)).body.id
    const url = `/tables/${tableId}/contents/${id}`

    await http().patch(url).set('Cookie', master).send({ visibility: 'ESCOLHIDOS', sharedWith: [] }).expect(400)
    // O Mestre (ou quem não é jogador da mesa) não entra na lista
    const masterId = (await prisma.user.findUniqueOrThrow({ where: { email: 'mestre@test.com' } })).id
    const res = await http().patch(url).set('Cookie', master).send({ visibility: 'ESCOLHIDOS', sharedWith: [anaId, masterId, 99999] }).expect(200)
    expect(res.body.sharedWith).toEqual([anaId])

    expect((await list(ana, tableId)).body.map((c: { title: string }) => c.title)).toEqual(['Segredo'])
    expect((await list(beto, tableId)).body).toEqual([])
  })

  it('só o Mestre cria, edita e apaga; quem não é membro recebe 404', async () => {
    const { master, ana, tableId } = await setup()
    await http().post(`/tables/${tableId}/contents`).set('Cookie', ana).send({ title: 'x' }).expect(403)
    const id = (await http().post(`/tables/${tableId}/contents`).set('Cookie', master).send({ title: 'Pista' }).expect(201)).body.id
    await http().patch(`/tables/${tableId}/contents/${id}`).set('Cookie', ana).send({ visibility: 'TODOS' }).expect(403)
    await http().delete(`/tables/${tableId}/contents/${id}`).set('Cookie', ana).expect(403)

    const outsider = await loginAs(app, prisma, 'fora@test.com')
    await http().get(`/tables/${tableId}/contents`).set('Cookie', outsider).expect(404)

    await http().delete(`/tables/${tableId}/contents/${id}`).set('Cookie', master).expect(204)
    expect((await list(master, tableId)).body).toEqual([])
  })

  it('imagem: o Mestre envia e tira', async () => {
    const { master, tableId } = await setup()
    const id = (await http().post(`/tables/${tableId}/contents`).set('Cookie', master).send({ title: 'Retrato' }).expect(201)).body.id
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
    const up = await http().post(`/tables/${tableId}/contents/${id}/image`).set('Cookie', master).attach('image', png, { filename: 'r.png', contentType: 'image/png' }).expect(200)
    expect(up.body.imageUrl).toContain(`/tables/${tableId}/contents/${id}.png`)
    const removed = await http().delete(`/tables/${tableId}/contents/${id}/image`).set('Cookie', master).expect(200)
    expect(removed.body.imageUrl).toBeNull()
  })
})
