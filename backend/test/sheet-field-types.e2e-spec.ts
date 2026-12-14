import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, loginAs } from './helpers'

/**
 * Tipos de campo novos da ficha do sistema (Fase 6b): Marcador (sim/não), Escolha (uma opção
 * de uma lista) e Marcas (N bolinhas). Na mesa, o Marcador e as Marcas mudam com toques.
 */
let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

const FIELDS = [
  { id: 'insp', label: 'Inspiração', type: 'MARCADOR' },
  { id: 'alin', label: 'Alinhamento', type: 'ESCOLHA', options: ['Leal', ' Neutro ', 'Caótico', 'Leal'] },
  { id: 'morte', label: 'Testes contra a morte', type: 'MARCAS', marks: 3 },
]

async function fantasySystem(cookie: string[]) {
  const res = await http().post('/systems').set('Cookie', cookie).send({ name: 'Fantasia', sheetFields: FIELDS, isPublic: true }).expect(201)
  return res.body as { id: number; sheetFields: unknown[] }
}

describe('Marcador, Escolha e Marcas', () => {
  it('o sistema guarda as opções e as marcas; Escolha sem opções e Marcas fora da faixa = 400', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const system = await fantasySystem(ana)
    expect(system.sheetFields).toEqual([
      { id: 'insp', label: 'Inspiração', type: 'MARCADOR' },
      { id: 'alin', label: 'Alinhamento', type: 'ESCOLHA', options: ['Leal', 'Neutro', 'Caótico'] },
      { id: 'morte', label: 'Testes contra a morte', type: 'MARCAS', marks: 3 },
    ])

    const empty = await http()
      .patch(`/systems/${system.id}`)
      .set('Cookie', ana)
      .send({ sheetFields: [{ label: 'Raça', type: 'ESCOLHA', options: [] }] })
      .expect(400)
    expect(empty.body.message).toBe('Raça: escreva as opções da escolha')
    const marks = await http()
      .patch(`/systems/${system.id}`)
      .set('Cookie', ana)
      .send({ sheetFields: [{ label: 'Exaustão', type: 'MARCAS', marks: 11 }] })
      .expect(400)
    expect(marks.body.message).toBe('De 1 a 10 marcas')
  })

  it('a ficha guarda os valores conferidos; opção fora da lista = 400', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const system = await fantasySystem(ana)
    const created = await http()
      .post('/characters')
      .set('Cookie', ana)
      .send({ name: 'Iris', race: 'Humana', systemId: system.id, systemSheet: { insp: true, alin: 'Neutro', morte: 5 } })
      .expect(201)
    const detail = await http().get(`/characters/${created.body.id}`).set('Cookie', ana).expect(200)
    expect(detail.body.systemSheet).toEqual({ insp: true, alin: 'Neutro', morte: 3 })

    const bad = await http().put(`/characters/${created.body.id}`).set('Cookie', ana).send({ name: 'Iris', race: 'Humana', systemSheet: { alin: 'Bom' } }).expect(400)
    expect(bad.body.message).toBe('Alinhamento: escolha uma das opções')

    // A opção que sai da lista some da ficha
    await http()
      .patch(`/systems/${system.id}`)
      .set('Cookie', ana)
      .send({ sheetFields: FIELDS.map((f) => (f.id === 'alin' ? { ...f, options: ['Leal', 'Caótico'] } : f)) })
      .expect(200)
    const after = await http().get(`/characters/${created.body.id}`).set('Cookie', ana).expect(200)
    expect(after.body.systemSheet).toEqual({ insp: true, morte: 3 })
  })

  it('na mesa, o dono e o Mestre marcam o Marcador e as Marcas; a Escolha não muda por toque', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const player = await loginAs(app, prisma, 'jogador@test.com')
    const system = await fantasySystem(master)
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId: system.id }).expect(201)).body as {
      id: number
      inviteCode: string
    }
    await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
    const character = await http().post('/characters').set('Cookie', player).send({ name: 'Iris', race: 'Humana', systemId: system.id }).expect(201)
    const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ characterId: character.body.id, x: 0, y: 0 }).expect(201))
      .body as { id: number }
    const put = (cookie: string[], field: string, current: number) =>
      http().put(`/tables/${table.id}/tokens/${token.id}/sheet-resource`).set('Cookie', cookie).send({ field, current })

    expect((await put(player, 'insp', 1).expect(200)).body).toEqual({ field: 'insp', value: true })
    expect((await put(master, 'morte', 2).expect(200)).body).toEqual({ field: 'morte', value: 2 })
    expect((await put(player, 'morte', 9).expect(200)).body.value).toBe(3)
    expect((await put(player, 'insp', 0).expect(200)).body.value).toBe(false)
    await put(player, 'alin', 1).expect(404)

    const sheet = await http().get(`/tables/${table.id}/tokens/${token.id}/sheet`).set('Cookie', player).expect(200)
    expect(sheet.body.systemSheet.values).toEqual({ insp: false, morte: 3 })
  })
})

describe('Seções', () => {
  it('a ficha guarda as seções na ordem do dono; a seção não guarda valor nem muda na mesa', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const fields = [
      { id: 'combate', label: 'Combate', type: 'SECAO' },
      { id: 'vida', label: 'Vida', type: 'RECURSO' },
      { id: 'for', label: 'Força', type: 'ATRIBUTO' },
      { id: 'magias', label: 'Magias', type: 'SECAO' },
      { id: 'mana', label: 'Mana', type: 'RECURSO' },
    ]
    const system = (await http().post('/systems').set('Cookie', master).send({ name: 'Fantasia', sheetFields: fields }).expect(201))
      .body as { id: number; sheetFields: unknown[] }
    expect(system.sheetFields).toEqual(fields)

    const bad = await http().patch(`/systems/${system.id}`).set('Cookie', master).send({ initiativeField: 'magias' }).expect(400)
    expect(bad.body.message).toBe('A iniciativa precisa ser um campo do tipo Atributo')

    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId: system.id }).expect(201)).body as { id: number }
    const character = await http()
      .post('/characters')
      .set('Cookie', master)
      .send({ name: 'Iris', race: 'Humana', systemId: system.id, systemSheet: { combate: 3, for: 12, magias: 'x' } })
      .expect(201)
    const detail = await http().get(`/characters/${character.body.id}`).set('Cookie', master).expect(200)
    expect(detail.body.systemSheet).toEqual({ for: 12 })

    const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ characterId: character.body.id, x: 0, y: 0 }).expect(201))
      .body as { id: number }
    await http().put(`/tables/${table.id}/tokens/${token.id}/sheet-resource`).set('Cookie', master).send({ field: 'combate', current: 1 }).expect(404)
  })
})
