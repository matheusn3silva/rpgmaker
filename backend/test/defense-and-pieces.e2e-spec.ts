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

/**
 * Mestre + jogador; o Mestre tem um Lobo no bestiário (Vitalidade 20, Defesa Física 9 e
 * Sobrenatural 3) e um NPC (Vida 15, Defesa Física 6), os dois na mesa; o jogador, a Iris.
 */
async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body as { id: number; inviteCode: string }
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
  const rpgClass = await ensureClass(prisma)
  const character = (await http().post('/characters').set('Cookie', player).send({ name: 'Iris', race: 'Humana', classId: rpgClass.id }).expect(201)).body as {
    id: number
  }
  const iris = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ characterId: character.id, x: 0, y: 0 }).expect(201))
    .body as { id: number; maxHp: number }
  const creature = (
    await http()
      .post('/creatures')
      .set('Cookie', master)
      .send({ name: 'Lobo', maxHp: 20, dexterity: 12, kind: 'MONSTRO', physicalDefense: 9, supernaturalDefense: 3 })
      .expect(201)
  ).body as { id: number }
  const wolf = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ creatureId: creature.id, x: 3, y: 0 }).expect(201)).body as {
    id: number
    name: string
  }
  const npc = (await http().post('/npcs').set('Cookie', master).send({ name: 'Capitão Rhys', maxHp: 15, physicalDefense: 6 }).expect(201)).body as { id: number }
  const rhys = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ npcId: npc.id, x: 5, y: 0 }).expect(201)).body as { id: number }
  return { master, player, tableId: table.id, characterId: character.id, iris, creatureId: creature.id, wolfId: wolf.id, npcId: npc.id, rhysId: rhys.id }
}

const row = (id: number) => prisma.tableToken.findUniqueOrThrow({ where: { id } })

describe('desconto da Defesa no dano', () => {
  it('cada tipo usa a sua Defesa (a cada 3, 1 a menos); Ignora não desconta; sem tipo, é físico', async () => {
    const { master, tableId, wolfId } = await setup()
    const hit = (body: object) => http().post(`/tables/${tableId}/tokens/${wolfId}/hit`).set('Cookie', master).send(body).expect(201)
    await hit({ kind: 'DANO', amount: 8, damageType: 'FISICO' })
    expect((await row(wolfId)).hp).toBe(20 - 5)
    await hit({ kind: 'DANO', amount: 8, damageType: 'SOBRENATURAL' })
    expect((await row(wolfId)).hp).toBe(15 - 7)
    await hit({ kind: 'DANO', amount: 3, damageType: 'IGNORA' })
    expect((await row(wolfId)).hp).toBe(8 - 3)
    // Golpe fraco contra muita Defesa: entra 0; sem tipo, é físico
    await hit({ kind: 'DANO', amount: 2 })
    expect((await row(wolfId)).hp).toBe(5)
    // A cura não passa pela Defesa
    await hit({ kind: 'CURA', amount: 4, damageType: 'FISICO' })
    expect((await row(wolfId)).hp).toBe(9)
    await http().post(`/tables/${tableId}/tokens/${wolfId}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 2, damageType: 'FOGO' }).expect(400)
  })

  it('a Defesa desconta antes do escudo; o NPC usa a da ficha; o personagem não tem Defesa', async () => {
    const { master, player, tableId, wolfId, rhysId, iris } = await setup()
    await http().patch(`/tables/${tableId}/tokens/${wolfId}`).set('Cookie', master).send({ shield: 4 }).expect(200)
    await http().post(`/tables/${tableId}/tokens/${wolfId}/hit`).set('Cookie', player).send({ kind: 'DANO', amount: 10, damageType: 'FISICO' }).expect(201)
    // 10 − 3 (Defesa) = 7: o escudo segura 4 e a Vida perde 3
    expect(await row(wolfId)).toMatchObject({ hp: 17, shield: 0 })
    await http().post(`/tables/${tableId}/tokens/${rhysId}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 5, damageType: 'FISICO' }).expect(201)
    expect((await row(rhysId)).hp).toBe(15 - 3)
    await http().post(`/tables/${tableId}/tokens/${iris.id}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 5, damageType: 'FISICO' }).expect(201)
    expect((await row(iris.id)).hp).toBe(iris.maxHp - 5)
  })

  it('habilidade com alvos: cada alvo desconta a Defesa do tipo escolhido na habilidade', async () => {
    const { player, tableId, characterId, iris, wolfId, rhysId } = await setup()
    const skill = (
      await http()
        .post(`/characters/${characterId}/skills`)
        .set('Cookie', player)
        .send({ name: 'Golpe', description: 'Dano 1d2+5', sparkCost: 1, targeting: { roll: 'DANO', damageType: 'FISICO' } })
        .expect(201)
    ).body
    expect(skill.targeting).toMatchObject({ roll: 'DANO', damageType: 'FISICO' })
    const res = await http()
      .post(`/tables/${tableId}/rolls`)
      .set('Cookie', player)
      .send({ tokenId: iris.id, skillId: skill.id, skillOrigin: 'character', targetTokenIds: [wolfId, rhysId] })
      .expect(201)
    const total = res.body.roll.total as number
    expect(total).toBeGreaterThanOrEqual(6)
    // Lobo: Defesa Física 9 (−3); Rhys: Defesa Física 6 (−2)
    expect((await row(wolfId)).hp).toBe(20 - (total - 3))
    expect((await row(rhysId)).hp).toBe(15 - (total - 2))
    const wolfHp = (await row(wolfId)).hp as number

    // Sem tipo, o dano da habilidade é sobrenatural (Lobo: Defesa Sobrenatural 3)
    const magic = (
      await http()
        .post(`/characters/${characterId}/skills`)
        .set('Cookie', player)
        .send({ name: 'Raio', description: 'Dano 1d2+5', sparkCost: 1, targeting: { roll: 'DANO' } })
        .expect(201)
    ).body
    expect(magic.targeting.damageType).toBe('SOBRENATURAL')
    const zap = await http()
      .post(`/tables/${tableId}/rolls`)
      .set('Cookie', player)
      .send({ tokenId: iris.id, skillId: magic.id, skillOrigin: 'character', targetTokenIds: [wolfId] })
      .expect(201)
    expect((await row(wolfId)).hp).toBe(wolfHp - (zap.body.roll.total - 1))
  })
})

describe('peças seguem a ficha salva da criatura e do NPC', () => {
  it('criatura: nome (com as cópias numeradas), Vitalidade máxima (a atual não passa) e DES; outro nome fica', async () => {
    const { master, tableId, creatureId, wolfId } = await setup()
    const copy = (await http().post(`/tables/${tableId}/tokens/${wolfId}/copy`).set('Cookie', master).expect(201)).body as { id: number; name: string }
    expect(copy.name).toBe('Lobo 2')
    await http().post(`/tables/${tableId}/tokens/${copy.id}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 5, damageType: 'IGNORA' }).expect(201)
    // Uma peça avulsa com outro nome não é da criatura: fica como está
    const loose = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Lobo Alfa', maxHp: 30, x: 8, y: 0 }).expect(201)).body

    await http().patch(`/creatures/${creatureId}`).set('Cookie', master).send({ name: 'Lobisomem', maxHp: 12, dexterity: 15 }).expect(200)
    expect(await row(wolfId)).toMatchObject({ name: 'Lobisomem', maxHp: 12, dexterity: 15, hp: null })
    // A cópia tinha 15 de 20: fica com 12 (o novo máximo)
    expect(await row(copy.id)).toMatchObject({ name: 'Lobisomem 2', maxHp: 12, dexterity: 15, hp: 12 })
    expect(await row(loose.id)).toMatchObject({ name: 'Lobo Alfa', maxHp: 30 })

    // Quem abre a mesa já vê a peça nova (o tempo real manda a mesma peça)
    const board = (await http().get(`/tables/${tableId}`).set('Cookie', master).expect(200)).body.board
    expect(board.tokens.find((t: { id: number }) => t.id === wolfId)).toMatchObject({ name: 'Lobisomem', maxHp: 12, hp: 12 })
  })

  it('NPC: nome, Vida e DES acompanham; a nova Defesa já vale no próximo dano', async () => {
    const { master, tableId, npcId, rhysId } = await setup()
    await http().patch(`/npcs/${npcId}`).set('Cookie', master).send({ name: 'Rhys, o Traidor', maxHp: 25, dexterity: 14, physicalDefense: 12 }).expect(200)
    expect(await row(rhysId)).toMatchObject({ name: 'Rhys, o Traidor', maxHp: 25, dexterity: 14 })
    await http().post(`/tables/${tableId}/tokens/${rhysId}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 10, damageType: 'FISICO' }).expect(201)
    expect((await row(rhysId)).hp).toBe(25 - 6)
  })
})
