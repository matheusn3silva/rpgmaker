import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, loginAs, officialSystemId } from './helpers'

/**
 * Ficha de NPC por sistema (decisão do autor em 2026-12-12): cada NPC é de um sistema. O RPG
 * Maker continua com a ficha de NPC do PDF; nos outros, o dono do sistema monta a ficha de NPC
 * (`npcFields`) e, na mesa, os Atributos e as Perícias dela rolam o teste.
 */
let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

const NPC_FIELDS = [
  { id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' },
  { id: 'furt', label: 'Furtividade', type: 'PERICIA', attribute: 'agi' },
  { id: 'def', label: 'Defesa', type: 'NUMERO' },
  { id: 'fol', label: 'Fôlego', type: 'RECURSO' },
]

/** Sistema "d20 + valor" com Agilidade na iniciativa e uma ficha de NPC própria. */
async function horrorSystem(cookie: string[]) {
  const res = await http()
    .post('/systems')
    .set('Cookie', cookie)
    .send({
      name: 'Horror',
      testRule: 'D20_MAIS_VALOR',
      sheetFields: [{ id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' }],
      initiativeField: 'agi',
      npcFields: NPC_FIELDS,
    })
    .expect(201)
  return res.body as { id: number; npcFields: typeof NPC_FIELDS }
}

describe('Ficha de NPC dos sistemas', () => {
  it('o sistema guarda a ficha de NPC; a cópia leva junto; campo sem nome = 400', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const system = await horrorSystem(master)
    expect(system.npcFields).toEqual(NPC_FIELDS)

    const edited = await http()
      .patch(`/systems/${system.id}`)
      .set('Cookie', master)
      .send({ npcFields: [...NPC_FIELDS, { label: 'Medo', type: 'NUMERO' }] })
      .expect(200)
    expect(edited.body.npcFields).toHaveLength(5)
    // A ficha de personagem não muda
    expect(edited.body.sheetFields).toEqual([{ id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' }])

    const copy = await http().post(`/systems/${system.id}/copy`).set('Cookie', master).expect(201)
    expect(copy.body.npcFields).toEqual(edited.body.npcFields)

    const bad = await http().patch(`/systems/${system.id}`).set('Cookie', master).send({ npcFields: [{ label: ' ', type: 'NUMERO' }] }).expect(400)
    expect(bad.body.message).toBe('Dê um nome para cada campo da ficha')
  })

  it('o RPG Maker não tem ficha de NPC de sistema; os prontos vêm com a de personagem, sem a Vida', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const official = await http().get(`/systems/${await officialSystemId(prisma)}`).set('Cookie', master).expect(200)
    expect(official.body.npcFields).toEqual([])

    const dnd = await prisma.rpgSystem.findUniqueOrThrow({ where: { key: 'DND5E' }, select: { id: true } })
    const detail = await http().get(`/systems/${dnd.id}`).set('Cookie', master).expect(200)
    const ids = (detail.body.npcFields as { id: string }[]).map((f) => f.id)
    expect(ids).toContain('des')
    expect(ids).not.toContain('pv')
    expect(ids).toHaveLength(detail.body.sheetFields.length - 1)
  })

  it('o NPC é do RPG Maker por padrão; num outro sistema guarda os valores da ficha de NPC dele', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const system = await horrorSystem(master)

    const old = (await http().post('/npcs').set('Cookie', master).send({ name: 'Velho Tomé' }).expect(201)).body
    expect(old.system).toMatchObject({ id: await officialSystemId(prisma), key: 'RPGMAKER', official: true })
    expect(old.systemSheet).toEqual({})

    const shade = await http()
      .post('/npcs')
      .set('Cookie', master)
      .send({ name: 'Sombra', systemId: system.id, systemSheet: { agi: 15, furt: 4, def: 12, fol: { current: 3, max: 5 }, sumiu: 9 } })
      .expect(201)
    expect(shade.body.system).toMatchObject({ id: system.id, name: 'Horror', official: false })
    expect(shade.body.systemSheet).toEqual({ agi: 15, furt: 4, def: 12, fol: { current: 3, max: 5 } })

    const bad = await http().post('/npcs').set('Cookie', master).send({ name: 'X', systemId: system.id, systemSheet: { agi: 'muito' } }).expect(400)
    expect(bad.body.message).toBe('Agilidade: digite um número')

    // Sistema privado de outra pessoa: não dá
    const other = await loginAs(app, prisma, 'outra@test.com')
    await http().post('/npcs').set('Cookie', other).send({ name: 'Y', systemId: system.id }).expect(400)
  })

  it('trocar o sistema guarda só os valores que a nova ficha de NPC também tem', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const system = await horrorSystem(master)
    const copy = (await http().post(`/systems/${system.id}/copy`).set('Cookie', master).expect(201)).body as { id: number }
    await http()
      .patch(`/systems/${copy.id}`)
      .set('Cookie', master)
      .send({ npcFields: [{ id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' }] })
      .expect(200)

    const npc = (await http().post('/npcs').set('Cookie', master).send({ name: 'Sombra', systemId: system.id, systemSheet: { agi: 15, def: 12 } }).expect(201)).body
    const moved = await http().patch(`/npcs/${npc.id}`).set('Cookie', master).send({ systemId: copy.id }).expect(200)
    expect(moved.body.systemSheet).toEqual({ agi: 15 })

    // Sem systemSheet, a edição mantém os valores
    const renamed = await http().patch(`/npcs/${npc.id}`).set('Cookie', master).send({ name: 'Sombra Velha' }).expect(200)
    expect(renamed.body.systemSheet).toEqual({ agi: 15 })
  })

  it('não dá para excluir um sistema com NPCs', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const system = await horrorSystem(master)
    const npc = (await http().post('/npcs').set('Cookie', master).send({ name: 'Sombra', systemId: system.id }).expect(201)).body
    const res = await http().delete(`/systems/${system.id}`).set('Cookie', master).expect(409)
    expect(res.body.message).toBe('Este sistema tem 1 NPC. Mude o sistema dele antes de excluir.')
    await http().delete(`/npcs/${npc.id}`).set('Cookie', master).expect(204)
    await http().delete(`/systems/${system.id}`).set('Cookie', master).expect(204)
  })
})

describe('NPC na mesa', () => {
  async function setup() {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const system = await horrorSystem(master)
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId: system.id }).expect(201)).body as { id: number }
    const npc = (await http().post('/npcs').set('Cookie', master).send({ name: 'Sombra', dexterity: 3, systemId: system.id, systemSheet: { agi: 15, furt: 4 } }).expect(201))
      .body as { id: number }
    return { master, system, tableId: table.id, npcId: npc.id }
  }

  it('a mesa só aceita NPCs do sistema dela e mostra a ficha de NPC do sistema', async () => {
    const { master, tableId, npcId } = await setup()
    const rpgMakerNpc = (await http().post('/npcs').set('Cookie', master).send({ name: 'Tomé' }).expect(201)).body as { id: number }
    const res = await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ npcId: rpgMakerNpc.id, x: 0, y: 0 }).expect(400)
    expect(res.body.message).toBe('Este NPC é de outro sistema de RPG. A mesa só aceita NPCs do sistema dela.')
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ npcId, x: 0, y: 0 }).expect(201)

    const detail = await http().get(`/tables/${tableId}`).set('Cookie', master).expect(200)
    expect(detail.body.system.npcFields).toEqual(NPC_FIELDS)
  })

  it('Atributos e Perícias da ficha de NPC rolam o teste pela regra da mesa', async () => {
    const { master, tableId, npcId } = await setup()
    const token = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ npcId, x: 0, y: 0 }).expect(201)).body as { id: number }

    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: token.id, sheetField: 'furt' }).expect(201)
    expect(res.body).toMatchObject({
      text: 'Furtividade',
      characterName: 'Sombra',
      roll: { test: { kind: 'PERICIA', name: 'Furtividade', value: 4, rule: 'D20_MAIS_VALOR' } },
    })
    const agi = await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: token.id, sheetField: 'agi' }).expect(201)
    expect(agi.body.roll.test).toMatchObject({ kind: 'ATRIBUTO', value: 15 })

    // Número e campo desconhecido não rolam
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: token.id, sheetField: 'def' }).expect(404)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: token.id, sheetField: 'nada' }).expect(404)
  })

  it('a iniciativa do NPC usa o Atributo da ficha de NPC (senão, a DES dele)', async () => {
    const { master, system, tableId, npcId } = await setup()
    const blank = (await http().post('/npcs').set('Cookie', master).send({ name: 'Vulto', dexterity: 7, systemId: system.id }).expect(201)).body as { id: number }
    const shade = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ npcId, x: 0, y: 0 }).expect(201)).body as { id: number }
    const ghost = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ npcId: blank.id, x: 2, y: 0 }).expect(201)).body as { id: number }

    // Ninguém com a mesa aberta: o servidor rola todos e a batalha começa
    const combat = (await http().post(`/tables/${tableId}/combat`).set('Cookie', master).send({}).expect(201)).body as {
      entries: { tokenId: number; roll: { natural: number; total: number } }[]
    }
    const roll = (id: number) => combat.entries.find((e) => e.tokenId === id)!.roll
    expect(roll(shade.id).total - roll(shade.id).natural).toBe(15)
    expect(roll(ghost.id).total - roll(ghost.id).natural).toBe(7)
  })
})
