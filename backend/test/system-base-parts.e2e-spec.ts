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

/** Padrão de um sistema de usuário: tudo menos o Arquétipo (só do RPG Maker). */
const ALL = ['ATRIBUTOS', 'PERICIAS', 'HABILIDADES']

/** Sistema "d20 genérico": só as perícias da base, com Força e PV próprios (PV = Vida na mesa). */
async function genericSystem(cookie: string[]) {
  const res = await http()
    .post('/systems')
    .set('Cookie', cookie)
    .send({
      name: 'd20 genérico',
      baseParts: ['PERICIAS'],
      sheetFields: [
        { id: 'for', label: 'Força', type: 'ATRIBUTO' },
        { id: 'pv', label: 'Pontos de Vida', type: 'RECURSO' },
      ],
      lifeField: 'pv',
    })
  expect(res.status).toBe(201)
  return res.body as { id: number; baseParts: string[]; lifeField: string | null }
}

describe('partes da ficha base no sistema', () => {
  it('padrão é a ficha completa; o dono escolhe as partes e o Recurso que é a Vida', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const plain = (await http().post('/systems').set('Cookie', ana).send({ name: 'Igual ao RPG Maker' }).expect(201)).body
    expect(plain).toMatchObject({ baseParts: ALL, lifeField: null })

    const generic = await genericSystem(ana)
    expect(generic).toMatchObject({ baseParts: ['PERICIAS'], lifeField: 'pv' })

    // Edição parcial mantém o resto; a cópia leva as partes e a Vida
    const renamed = (await http().patch(`/systems/${generic.id}`).set('Cookie', ana).send({ name: 'd20' }).expect(200)).body
    expect(renamed).toMatchObject({ baseParts: ['PERICIAS'], lifeField: 'pv' })
    const copy = (await http().post(`/systems/${generic.id}/copy`).set('Cookie', ana).expect(201)).body
    expect(copy).toMatchObject({ baseParts: ['PERICIAS'], lifeField: 'pv' })

    // Ligar os Atributos: a Vida volta a vir da ficha base
    const withAttributes = (await http().patch(`/systems/${generic.id}`).set('Cookie', ana).send({ baseParts: ['ATRIBUTOS'] }).expect(200)).body
    expect(withAttributes).toMatchObject({ baseParts: ['ATRIBUTOS'], lifeField: null })
  })

  it('valida dependências e o campo de Vida', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const bad = (body: Record<string, unknown>) => http().post('/systems').set('Cookie', ana).send({ name: 'X', ...body })
    expect((await bad({ baseParts: ['ARQUETIPO', 'ATRIBUTOS'] }).expect(400)).body.message).toContain('só do RPG Maker')
    await bad({ baseParts: ['MAGIA'] }).expect(400)
    await bad({ baseParts: [], sheetFields: [{ id: 'for', label: 'Força', type: 'ATRIBUTO' }], lifeField: 'for' }).expect(400)
    await bad({ baseParts: [], lifeField: 'nada' }).expect(400)
  })

  it('remover o campo de Vida deixa o sistema sem Vida (sem erro)', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const generic = await genericSystem(ana)
    const edited = (await http()
      .patch(`/systems/${generic.id}`)
      .set('Cookie', ana)
      .send({ sheetFields: [{ id: 'for', label: 'Força', type: 'ATRIBUTO' }] })
      .expect(200)).body
    expect(edited.lifeField).toBeNull()
  })

  it('o sistema escolhe o Atributo da iniciativa (padrão: a DES); a cópia leva; campo que some cai sozinho', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const fields = [
      { id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' },
      { id: 'pv', label: 'Pontos de Vida', type: 'RECURSO' },
    ]
    const system = (await http().post('/systems').set('Cookie', ana).send({ name: 'Ágil', sheetFields: fields, initiativeField: 'agi' }).expect(201)).body
    expect(system.initiativeField).toBe('agi')
    expect((await http().post(`/systems/${system.id}/copy`).set('Cookie', ana).expect(201)).body.initiativeField).toBe('agi')
    const bad = await http().patch(`/systems/${system.id}`).set('Cookie', ana).send({ initiativeField: 'pv' }).expect(400)
    expect(bad.body.message).toBe('A iniciativa precisa ser um campo do tipo Atributo')
    const dropped = (await http().patch(`/systems/${system.id}`).set('Cookie', ana).send({ sheetFields: [fields[1]] }).expect(200)).body
    expect(dropped.initiativeField).toBeNull()
    expect((await genericSystem(ana) as { initiativeField?: string | null }).initiativeField).toBeNull()
  })

  it('o oficial tem a ficha completa', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const list = (await http().get('/systems').set('Cookie', ana)).body as { id: number }[]
    expect((await http().get(`/systems/${list[0]!.id}`).set('Cookie', ana).expect(200)).body).toMatchObject({ baseParts: ['ARQUETIPO', ...ALL], lifeField: null })
  })

  it('a cópia do RPG Maker fica sem o Arquétipo (só o oficial tem)', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const list = (await http().get('/systems').set('Cookie', ana)).body as { id: number }[]
    const copy = (await http().post(`/systems/${list[0]!.id}/copy`).set('Cookie', ana).expect(201)).body
    expect(copy.baseParts).toEqual(ALL)
  })
})

describe('ficha e mesa de um sistema sem Arquétipo e sem Atributos', () => {
  async function setup() {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const player = await loginAs(app, prisma, 'jogadora@test.com')
    const system = await genericSystem(master)
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId: system.id }).expect(201)).body
    await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
    return { master, player, system, tableId: table.id as number }
  }

  it('a ficha não pede classe (e descarta uma de outro sistema) e volta sem Centelha', async () => {
    const { player, system } = await setup()
    const rpgClass = await ensureClass(prisma)
    const created = await http()
      .post('/characters')
      .set('Cookie', player)
      .send({ name: 'Rook', race: 'Humano', systemId: system.id, classId: rpgClass.id, systemSheet: { for: 14, pv: { current: 9, max: 12 } } })
      .expect(201)
    const sheet = (await http().get(`/characters/${created.body.id}`).set('Cookie', player).expect(200)).body
    expect(sheet).toMatchObject({ classId: null, class_name: null, archetype: null })
    expect(sheet.status.spark).toBe(0)
    expect(sheet.system).toMatchObject({ baseParts: ['PERICIAS'], lifeField: 'pv' })

    // O sistema oficial continua exigindo o arquétipo
    await http().post('/characters').set('Cookie', player).send({ name: 'Iris', race: 'Humana' }).expect(400)

    const list = (await http().get('/characters').set('Cookie', player).expect(200)).body.data
    expect(list[0]).toMatchObject({ class_name: null, system: { baseParts: ['PERICIAS'] } })
  })

  it('na mesa: Vida da peça vem do Recurso, sem Centelha; a ficha só traz o que o sistema usa', async () => {
    const { player, system, tableId } = await setup()
    const character = (await http()
      .post('/characters')
      .set('Cookie', player)
      .send({ name: 'Rook', race: 'Humano', systemId: system.id, systemSheet: { for: 14, pv: { current: 9, max: 12 } } })
      .expect(201)).body
    const token = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', player).send({ characterId: character.id, x: 0, y: 0 }).expect(201)).body
    expect(token).toMatchObject({ hp: 12, maxHp: 12, spark: null, maxSpark: null, embers: null })
    expect(token.character).not.toHaveProperty('systemSheet')

    const hit = (await http().post(`/tables/${tableId}/tokens/${token.id}/hit`).set('Cookie', player).send({ kind: 'DANO', amount: 5 }).expect(201)).body
    expect(hit.hp).toBe(7)

    const sheet = (await http().get(`/tables/${tableId}/tokens/${token.id}/sheet`).set('Cookie', player).expect(200)).body
    expect(sheet).toMatchObject({ baseParts: ['PERICIAS'], className: null, attributes: null, derived: null, status: null, systemSheet: { lifeField: 'pv' } })
    expect(sheet.skills).toEqual([])

    // Testes de partes que o sistema não usa: 400; os campos próprios rolam
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId: token.id, attribute: 'strength' }).expect(400)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId: token.id, sheetField: 'for' }).expect(201)
  })
})
