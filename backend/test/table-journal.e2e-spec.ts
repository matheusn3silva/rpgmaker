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
  return { master, ana, beto, tableId: table.id as number }
}

const url = (tableId: number, entryId?: number) => `/tables/${tableId}/journal${entryId ? `/${entryId}` : ''}`

describe('registro da aventura', () => {
  it('todo membro escreve e todos leem, do mais recente ao mais antigo', async () => {
    const { master, ana, beto, tableId } = await setup()
    const first = await http().post(url(tableId)).set('Cookie', ana).send({ title: ' Sessão 1 ', body: 'Chegamos a **Vael**.' }).expect(201)
    expect(first.body).toMatchObject({ title: 'Sessão 1', body: 'Chegamos a **Vael**.', authorName: expect.any(String) })
    await http().post(url(tableId)).set('Cookie', master).send({ title: 'Sessão 2', body: 'A cripta.' }).expect(201)

    const seen = (await http().get(url(tableId)).set('Cookie', beto).expect(200)).body
    expect(seen.map((e: { title: string }) => e.title)).toEqual(['Sessão 2', 'Sessão 1'])
  })

  it('só o autor ou o Mestre editam e apagam', async () => {
    const { master, ana, beto, tableId } = await setup()
    const entry = (await http().post(url(tableId)).set('Cookie', ana).send({ title: 'Diário da Ana', body: 'Hoje…' }).expect(201)).body

    await http().patch(url(tableId, entry.id)).set('Cookie', beto).send({ body: 'Mudei' }).expect(403)
    await http().delete(url(tableId, entry.id)).set('Cookie', beto).expect(403)

    const edited = await http().patch(url(tableId, entry.id)).set('Cookie', ana).send({ body: 'Hoje, de novo.' }).expect(200)
    expect(edited.body).toMatchObject({ title: 'Diário da Ana', body: 'Hoje, de novo.' })

    await http().delete(url(tableId, entry.id)).set('Cookie', master).expect(204)
    expect((await http().get(url(tableId)).set('Cookie', ana).expect(200)).body).toEqual([])
  })

  it('validação: título e texto obrigatórios', async () => {
    const { ana, tableId } = await setup()
    const res = await http().post(url(tableId)).set('Cookie', ana).send({ title: '  ', body: '' }).expect(400)
    expect(res.body.message).toMatch(/título|Escreva/)
  })

  it('quem não é membro recebe 404; entrada de outra mesa também', async () => {
    const { master, tableId } = await setup()
    const outsider = await loginAs(app, prisma, 'fora@test.com')
    await http().get(url(tableId)).set('Cookie', outsider).expect(404)
    await http().post(url(tableId)).set('Cookie', outsider).send({ title: 'X', body: 'Y' }).expect(404)

    const other = (await http().post('/tables').set('Cookie', outsider).send({ name: 'Outra' }).expect(201)).body
    const foreign = (await http().post(url(other.id)).set('Cookie', outsider).send({ title: 'X', body: 'Y' }).expect(201)).body
    await http().patch(url(tableId, foreign.id)).set('Cookie', master).send({ body: 'Z' }).expect(404)
  })

  it('pagina de 20 em 20 com ?before=', async () => {
    const { ana, tableId } = await setup()
    const author = await prisma.user.findUniqueOrThrow({ where: { email: 'ana@test.com' } })
    await prisma.tableJournalEntry.createMany({
      data: Array.from({ length: 25 }, (_, i) => ({ tableId, authorId: author.id, title: `E${i + 1}`, body: '.' })),
    })
    const page1 = (await http().get(url(tableId)).set('Cookie', ana).expect(200)).body
    expect(page1).toHaveLength(20)
    expect(page1[0].title).toBe('E25')
    const page2 = (await http().get(`${url(tableId)}?before=${page1[19].id}`).set('Cookie', ana).expect(200)).body
    expect(page2.map((e: { title: string }) => e.title)).toEqual(['E5', 'E4', 'E3', 'E2', 'E1'])
  })

  it('a conta excluída deixa a entrada sem autor, e só o Mestre pode mexer nela', async () => {
    const { master, ana, tableId } = await setup()
    const beto = await prisma.user.findUniqueOrThrow({ where: { email: 'beto@test.com' } })
    const entry = await prisma.tableJournalEntry.create({ data: { tableId, authorId: beto.id, title: 'Do Beto', body: '.' } })
    await prisma.tableMember.deleteMany({ where: { userId: beto.id } })
    await prisma.user.delete({ where: { id: beto.id } })

    const [seen] = (await http().get(url(tableId)).set('Cookie', ana).expect(200)).body
    expect(seen).toMatchObject({ id: entry.id, authorId: null, authorName: null })
    await http().patch(url(tableId, entry.id)).set('Cookie', ana).send({ body: 'x' }).expect(403)
    await http().patch(url(tableId, entry.id)).set('Cookie', master).send({ body: 'x' }).expect(200)
  })
})
