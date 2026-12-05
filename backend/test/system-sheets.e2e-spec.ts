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

interface Field {
  id: string
  label: string
  type: string
}

const FIELDS = [
  { label: 'Força', type: 'ATRIBUTO' },
  { label: 'Furtividade', type: 'PERICIA' },
  { label: 'Sanidade', type: 'RECURSO' },
  { label: 'Defesa', type: 'NUMERO' },
  { label: 'Antecedente', type: 'TEXTO' },
]

/** Sistema da Ana com ficha própria (teste d100 abaixo do valor). */
async function horrorSystem(cookie: string[]) {
  const res = await http().post('/systems').set('Cookie', cookie).send({ name: 'Horror', testRule: 'D100_ABAIXO', sheetFields: FIELDS })
  expect(res.status).toBe(201)
  const fields = res.body.sheetFields as Field[]
  const id = (label: string) => fields.find((f) => f.label === label)!.id
  return { id: res.body.id as number, fields, field: id }
}

describe('campos da ficha no sistema', () => {
  it('cria com ids gerados, edita mantendo os ids e copia junto', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const system = await horrorSystem(ana)
    expect(system.fields.map((f) => f.type)).toEqual(['ATRIBUTO', 'PERICIA', 'RECURSO', 'NUMERO', 'TEXTO'])
    expect(new Set(system.fields.map((f) => f.id)).size).toBe(5)

    // Renomear mantém o id; campo novo ganha outro
    const renamed = system.fields.map((f) => (f.label === 'Força' ? { ...f, label: 'Vigor' } : f))
    const edited = await http()
      .patch(`/systems/${system.id}`)
      .set('Cookie', ana)
      .send({ sheetFields: [...renamed, { label: 'Sorte', type: 'NUMERO' }] })
      .expect(200)
    const after = edited.body.sheetFields as Field[]
    expect(after[0]).toEqual({ id: system.field('Força'), label: 'Vigor', type: 'ATRIBUTO' })
    expect(after).toHaveLength(6)
    expect(system.fields.map((f) => f.id)).not.toContain(after[5]!.id)

    const copy = await http().post(`/systems/${system.id}/copy`).set('Cookie', ana).expect(201)
    expect(copy.body.sheetFields).toEqual(after)
  })

  it('valida nome e tipo dos campos', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    await http().post('/systems').set('Cookie', ana).send({ name: 'X', sheetFields: [{ label: '', type: 'NUMERO' }] }).expect(400)
    await http().post('/systems').set('Cookie', ana).send({ name: 'X', sheetFields: [{ label: 'A', type: 'DADO' }] }).expect(400)
  })

  it('o oficial não tem campos próprios', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const list = (await http().get('/systems').set('Cookie', ana)).body as { id: number }[]
    const res = await http().get(`/systems/${list[0]!.id}`).set('Cookie', ana).expect(200)
    expect(res.body.sheetFields).toEqual([])
  })
})

describe('valores na ficha do personagem', () => {
  it('salva, devolve com os campos do sistema e mantém ao editar sem enviar', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const system = await horrorSystem(ana)
    const rpgClass = await ensureClass(prisma)
    const values = {
      [system.field('Força')]: 60,
      [system.field('Sanidade')]: { current: 40, max: 50 },
      [system.field('Antecedente')]: 'Ex-policial',
      outro: 1,
    }
    const created = await http()
      .post('/characters')
      .set('Cookie', ana)
      .send({ name: 'Iris', race: 'Humana', classId: rpgClass.id, systemId: system.id, systemSheet: values })
      .expect(201)

    const detail = await http().get(`/characters/${created.body.id}`).set('Cookie', ana).expect(200)
    expect(detail.body.system.sheetFields).toHaveLength(5)
    expect(detail.body.systemSheet).toEqual({
      [system.field('Força')]: 60,
      [system.field('Sanidade')]: { current: 40, max: 50 },
      [system.field('Antecedente')]: 'Ex-policial',
    })

    // Edição sem `systemSheet` (ex.: cliente antigo) não apaga os valores
    await http().put(`/characters/${created.body.id}`).set('Cookie', ana).send({ name: 'Iris', race: 'Humana', classId: rpgClass.id }).expect(200)
    const again = await http().get(`/characters/${created.body.id}`).set('Cookie', ana)
    expect(again.body.systemSheet[system.field('Força')]).toBe(60)
  })

  it('valor no formato errado → 400 com o nome do campo', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const system = await horrorSystem(ana)
    const rpgClass = await ensureClass(prisma)
    const res = await http()
      .post('/characters')
      .set('Cookie', ana)
      .send({ name: 'Iris', race: 'Humana', classId: rpgClass.id, systemId: system.id, systemSheet: { [system.field('Força')]: 'muita' } })
      .expect(400)
    expect(res.body.message).toBe('Força: digite um número')
  })

  it('ficha do oficial ignora valores (o oficial não tem campos próprios)', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const rpgClass = await ensureClass(prisma)
    const created = await http()
      .post('/characters')
      .set('Cookie', ana)
      .send({ name: 'Iris', race: 'Humana', classId: rpgClass.id, systemSheet: { qualquer: 1 } })
      .expect(201)
    const detail = await http().get(`/characters/${created.body.id}`).set('Cookie', ana)
    expect(detail.body.systemSheet).toEqual({})
  })
})

describe('ficha do sistema na mesa', () => {
  /** Mesa com o sistema Horror; o jogador põe a Iris (Furtividade 45, Sanidade 40/50). */
  async function setup() {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const player = await loginAs(app, prisma, 'jogador@test.com')
    const system = await horrorSystem(master)
    await http().patch(`/systems/${system.id}`).set('Cookie', master).send({ isPublic: true }).expect(200)
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId: system.id }).expect(201)).body as {
      id: number
      inviteCode: string
    }
    await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
    const rpgClass = await ensureClass(prisma)
    const character = await http()
      .post('/characters')
      .set('Cookie', player)
      .send({
        name: 'Iris',
        race: 'Humana',
        classId: rpgClass.id,
        systemId: system.id,
        systemSheet: { [system.field('Furtividade')]: 45, [system.field('Sanidade')]: { current: 40, max: 50 } },
      })
      .expect(201)
    const token = await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ characterId: character.body.id, x: 0, y: 0 }).expect(201)
    return { master, player, system, tableId: table.id, tokenId: token.body.id as number }
  }

  it('a ficha na mesa traz os campos e os valores', async () => {
    const { player, system, tableId, tokenId } = await setup()
    const sheet = await http().get(`/tables/${tableId}/tokens/${tokenId}/sheet`).set('Cookie', player).expect(200)
    expect(sheet.body.systemSheet.fields).toHaveLength(5)
    expect(sheet.body.systemSheet.values).toEqual({
      [system.field('Furtividade')]: 45,
      [system.field('Sanidade')]: { current: 40, max: 50 },
    })
    expect(sheet.body.systemSheet.stored).toBeUndefined()
  })

  it('perícia do sistema rola o teste pela regra do sistema, com o valor da ficha', async () => {
    const { player, system, tableId, tokenId } = await setup()
    const res = await http()
      .post(`/tables/${tableId}/rolls`)
      .set('Cookie', player)
      .send({ tokenId, sheetField: system.field('Furtividade') })
      .expect(201)
    expect(res.body).toMatchObject({
      text: 'Furtividade',
      characterName: 'Iris',
      roll: { formula: '1d100', test: { kind: 'PERICIA', name: 'Furtividade', value: 45, rule: 'D100_ABAIXO' } },
    })
  })

  it('só atributos e perícias rolam; campo desconhecido → 404', async () => {
    const { player, system, tableId, tokenId } = await setup()
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, sheetField: system.field('Defesa') }).expect(404)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, sheetField: 'nada' }).expect(404)
  })

  it('o dono e o Mestre mudam o recurso (entre 0 e o máximo); os outros campos ficam', async () => {
    const { master, player, system, tableId, tokenId } = await setup()
    const san = system.field('Sanidade')
    const res = await http().put(`/tables/${tableId}/tokens/${tokenId}/sheet-resource`).set('Cookie', player).send({ field: san, current: 35 }).expect(200)
    expect(res.body).toEqual({ field: san, value: { current: 35, max: 50 } })

    const capped = await http().put(`/tables/${tableId}/tokens/${tokenId}/sheet-resource`).set('Cookie', master).send({ field: san, current: 99 }).expect(200)
    expect(capped.body.value).toEqual({ current: 50, max: 50 })

    const sheet = await http().get(`/tables/${tableId}/tokens/${tokenId}/sheet`).set('Cookie', player)
    expect(sheet.body.systemSheet.values[system.field('Furtividade')]).toBe(45)

    await http()
      .put(`/tables/${tableId}/tokens/${tokenId}/sheet-resource`)
      .set('Cookie', player)
      .send({ field: system.field('Força'), current: 1 })
      .expect(404)
  })

  it('outro jogador não mexe no recurso de quem não é dele', async () => {
    const { master, system, tableId, tokenId } = await setup()
    const other = await loginAs(app, prisma, 'outro@test.com')
    const { inviteCode } = (await http().get(`/tables/${tableId}`).set('Cookie', master)).body as { inviteCode: string }
    await http().post('/tables/join').set('Cookie', other).send({ code: inviteCode }).expect(200)
    await http()
      .put(`/tables/${tableId}/tokens/${tokenId}/sheet-resource`)
      .set('Cookie', other)
      .send({ field: system.field('Sanidade'), current: 1 })
      .expect(403)
  })
})
