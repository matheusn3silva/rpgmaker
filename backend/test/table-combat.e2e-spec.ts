import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, ensureClass, ensureProficiency, loginAs } from './helpers'

let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

/** Mestre + jogador; o jogador tem a Iris (Vida 10, Centelha 10) e o Mestre um Lobo (Vida 12). */
async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const outsider = await loginAs(app, prisma, 'fora@test.com')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body as { id: number; inviteCode: string }
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)

  const rpgClass = await ensureClass(prisma)
  const prof = await ensureProficiency(prisma)
  const character = (
    await http()
      .post('/characters')
      .set('Cookie', player)
      .send({ name: 'Iris', race: 'Humana', classId: rpgClass.id, proficiencies: [{ proficiencyId: prof.id, value: 7 }] })
      .expect(201)
  ).body as { id: number }
  const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ characterId: character.id, x: 0, y: 0 }).expect(201))
    .body as { id: number; maxHp: number; maxSpark: number }
  const wolf = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ name: 'Lobo', maxHp: 12, x: 3, y: 0 }).expect(201))
    .body as { id: number }
  return { master, player, outsider, tableId: table.id, token, wolfId: wolf.id, profId: prof.id }
}

describe('escudo e dano/cura', () => {
  it('o escudo absorve o dano antes da Vida; a cura não passa do máximo', async () => {
    const { master, tableId, wolfId } = await setup()
    const base = `/tables/${tableId}/tokens/${wolfId}`
    await http().patch(base).set('Cookie', master).send({ shield: 5 }).expect(200)

    let res = await http().post(`${base}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 3 }).expect(201)
    expect(res.body).toMatchObject({ hp: 12, shield: 2 })
    res = await http().post(`${base}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 6 }).expect(201)
    expect(res.body).toMatchObject({ hp: 8, shield: 0 })
    res = await http().post(`${base}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 50 }).expect(201)
    expect(res.body).toMatchObject({ hp: 0 })
    res = await http().post(`${base}/hit`).set('Cookie', master).send({ kind: 'CURA', amount: 99 }).expect(201)
    expect(res.body).toMatchObject({ hp: 12, shield: 0 })
  })

  it('valida o pedido; dano e cura valem para qualquer pessoa da mesa (o escudo, só para quem controla)', async () => {
    const { master, player, outsider, tableId, token, wolfId } = await setup()
    await http().post(`/tables/${tableId}/tokens/${wolfId}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 0 }).expect(400)
    await http().post(`/tables/${tableId}/tokens/${wolfId}/hit`).set('Cookie', master).send({ kind: 'SOCO', amount: 2 }).expect(400)
    await http().patch(`/tables/${tableId}/tokens/${wolfId}`).set('Cookie', master).send({ shield: -1 }).expect(400)

    // O jogador acerta o Lobo do Mestre, mas a resposta não conta a Vida secreta dele
    const wolf = await http().post(`/tables/${tableId}/tokens/${wolfId}/hit`).set('Cookie', player).send({ kind: 'DANO', amount: 2 }).expect(201)
    expect(wolf.body).toMatchObject({ hp: 0, maxHp: 0, shield: 0 })
    expect((await prisma.tableToken.findUniqueOrThrow({ where: { id: wolfId } })).hp).toBe(10)
    await http().patch(`/tables/${tableId}/tokens/${wolfId}`).set('Cookie', player).send({ shield: 3 }).expect(403)
    await http().post(`/tables/${tableId}/tokens/${token.id}/hit`).set('Cookie', outsider).send({ kind: 'DANO', amount: 2 }).expect(404)
    // O dono e o Mestre mexem na peça do personagem
    await http().post(`/tables/${tableId}/tokens/${token.id}/hit`).set('Cookie', player).send({ kind: 'DANO', amount: 2 }).expect(201)
    const res = await http().post(`/tables/${tableId}/tokens/${token.id}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 1 }).expect(201)
    expect(res.body.hp).toBe(token.maxHp - 3)
  })

  it('dois danos ao mesmo tempo não se perdem', async () => {
    const { master, tableId, wolfId } = await setup()
    const hit = () => http().post(`/tables/${tableId}/tokens/${wolfId}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 2 })
    await Promise.all([hit(), hit(), hit()])
    const row = await prisma.tableToken.findUniqueOrThrow({ where: { id: wolfId } })
    expect(row.hp).toBe(6)
  })
})

describe('efeitos', () => {
  it('Vida máxima a mais sobe o máximo e o atual; tirar o efeito volta ao normal', async () => {
    const { player, tableId, token } = await setup()
    const base = `/tables/${tableId}/tokens/${token.id}`
    await http().post(`${base}/hit`).set('Cookie', player).send({ kind: 'DANO', amount: 4 }).expect(201)

    const added = await http().post(`${base}/effects`).set('Cookie', player).send({ name: 'Fortalecido', kind: 'BUFF', maxHp: 5, maxSpark: 2 }).expect(201)
    expect(added.body).toMatchObject({ maxHp: token.maxHp + 5, hp: token.maxHp + 1, maxSpark: token.maxSpark + 2, spark: token.maxSpark + 2 })
    const effect = added.body.effects[0] as { id: string }
    expect(added.body.effects).toEqual([{ id: effect.id, name: 'Fortalecido', kind: 'BUFF', icon: null, maxHp: 5, maxSpark: 2, test: null, perTurn: 0, turns: null, skipTurn: false }])

    const removed = await http().delete(`${base}/effects/${effect.id}`).set('Cookie', player).expect(200)
    expect(removed.body).toMatchObject({ maxHp: token.maxHp, hp: token.maxHp, effects: [] })
    await http().delete(`${base}/effects/${effect.id}`).set('Cookie', player).expect(404)
    await http().delete(`${base}/effects/NAO-EXISTE`).set('Cookie', player).expect(404)
  })

  it('valida o efeito, limita a quantidade e criaturas não ganham Centelha', async () => {
    const { master, player, tableId, wolfId } = await setup()
    const url = `/tables/${tableId}/tokens/${wolfId}/effects`
    await http().post(url).set('Cookie', master).send({ name: '', kind: 'BUFF' }).expect(400)
    await http().post(url).set('Cookie', master).send({ name: 'X', kind: 'BOM' }).expect(400)
    await http().post(url).set('Cookie', master).send({ name: 'X', kind: 'BUFF', test: 'TALVEZ' }).expect(400)
    await http().post(url).set('Cookie', master).send({ name: 'X', kind: 'BUFF', icon: 'bomba' }).expect(400)

    const res = await http().post(url).set('Cookie', master).send({ name: 'Raiva', kind: 'BUFF', maxSpark: 3 }).expect(201)
    expect(res.body.effects[0]).toMatchObject({ maxSpark: 0 })
    // Qualquer pessoa da mesa põe efeitos, com ícone, no Lobo do Mestre
    const bleeding = await http().post(url).set('Cookie', player).send({ name: 'Sangrando', kind: 'DEBUFF', icon: 'bleed', perTurn: -2 }).expect(201)
    expect(bleeding.body.effects[1]).toMatchObject({ name: 'Sangrando', icon: 'bleed', perTurn: 0 })
    for (let i = 2; i < 12; i++) await http().post(url).set('Cookie', master).send({ name: `E${i}`, kind: 'DEBUFF' }).expect(201)
    await http().post(url).set('Cookie', master).send({ name: 'Demais', kind: 'DEBUFF' }).expect(400)
  })

  it('a desvantagem de um efeito entra no teste e anula a vantagem pedida', async () => {
    const { player, tableId, token, profId } = await setup()
    await http().post(`/tables/${tableId}/tokens/${token.id}/effects`).set('Cookie', player).send({ name: 'Cego', kind: 'DEBUFF', test: 'DESVANTAGEM' }).expect(201)

    let roll = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId: token.id, proficiencyId: profId }).expect(201)
    expect(roll.body.roll.test).toMatchObject({ mode: 'DESVANTAGEM', effects: ['Cego'] })
    roll = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId: token.id, proficiencyId: profId, mode: 'VANTAGEM' }).expect(201)
    expect(roll.body.roll.test).toMatchObject({ mode: 'NORMAL', effects: ['Cego'] })
  })

  it('Vida secreta: o jogador vê o nome do efeito do Lobo, mas não o escudo nem os números', async () => {
    const { master, player, tableId, wolfId } = await setup()
    await http().patch(`/tables/${tableId}/tokens/${wolfId}`).set('Cookie', master).send({ shield: 4 }).expect(200)
    await http().post(`/tables/${tableId}/tokens/${wolfId}/effects`).set('Cookie', master).send({ name: 'Fúria', kind: 'BUFF', maxHp: 6 }).expect(201)

    const seen = (await http().get(`/tables/${tableId}`).set('Cookie', player).expect(200)).body.board.tokens.find((t: { id: number }) => t.id === wolfId)
    expect(seen).toMatchObject({ hp: 0, maxHp: 0, shield: 0, effects: [expect.objectContaining({ name: 'Fúria', maxHp: 0 })] })
    const master_ = (await http().get(`/tables/${tableId}`).set('Cookie', master).expect(200)).body.board.tokens.find((t: { id: number }) => t.id === wolfId)
    expect(master_).toMatchObject({ hp: 18, maxHp: 18, shield: 4 })
  })
})

describe('morte', () => {
  it('só o Mestre marca, só sem Vida; a peça morta não muda recursos nem rola testes', async () => {
    const { master, player, tableId, token, profId } = await setup()
    const base = `/tables/${tableId}/tokens/${token.id}`
    await http().post(`${base}/death`).set('Cookie', master).send({ dead: true }).expect(400)
    await http().post(`${base}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 999 }).expect(201)
    await http().post(`${base}/death`).set('Cookie', player).send({ dead: true }).expect(403)
    await http().post(`${base}/death`).set('Cookie', master).send({ dead: 'sim' }).expect(400)

    const dead = await http().post(`${base}/death`).set('Cookie', master).send({ dead: true }).expect(201)
    expect(dead.body).toMatchObject({ dead: true, hp: 0 })

    await http().post(`${base}/hit`).set('Cookie', master).send({ kind: 'CURA', amount: 5 }).expect(400)
    await http().patch(base).set('Cookie', player).send({ hp: 3 }).expect(400)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId: token.id, proficiencyId: profId }).expect(400)
    // Ainda dá para arrastar o corpo
    await http().patch(base).set('Cookie', master).send({ x: 5, y: 5 }).expect(200)

    // O chat registra a morte
    const messages = (await http().get(`/tables/${tableId}/messages`).set('Cookie', player).expect(200)).body as { text: string }[]
    expect(messages.map((m) => m.text)).toContain('Iris morreu.')

    // O Mestre desfaz; depois a cura volta a funcionar
    const alive = await http().post(`${base}/death`).set('Cookie', master).send({ dead: false }).expect(201)
    expect(alive.body.dead).toBe(false)
    await http().post(`${base}/hit`).set('Cookie', master).send({ kind: 'CURA', amount: 5 }).expect(201)
  })

  it('marcar duas vezes não repete o aviso no chat', async () => {
    const { master, tableId, wolfId } = await setup()
    const base = `/tables/${tableId}/tokens/${wolfId}`
    await http().post(`${base}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 99 }).expect(201)
    await http().post(`${base}/death`).set('Cookie', master).send({ dead: true }).expect(201)
    await http().post(`${base}/death`).set('Cookie', master).send({ dead: true }).expect(201)
    const messages = (await http().get(`/tables/${tableId}/messages`).set('Cookie', master).expect(200)).body as { text: string }[]
    expect(messages.filter((m) => m.text === 'Lobo morreu.')).toHaveLength(1)
  })
})

describe('tamanho da peça', () => {
  it('a peça nova entra com 2×2; dá para pedir outro tamanho', async () => {
    const { master, tableId } = await setup()
    const place = (body: Record<string, unknown>) => http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send(body).expect(201)
    expect((await place({ name: 'Bandido', x: 20, y: 20 })).body).toMatchObject({ size: 2, x: 20, y: 20 })
    expect((await place({ name: 'Rato', x: 30, y: 30, size: 1 })).body).toMatchObject({ size: 1, x: 30, y: 30 })
  })

  it('cresce se couber; peça grande ocupa todas as suas casas', async () => {
    const { master, player, tableId, token, wolfId } = await setup()
    // Iris em (0,0) e Lobo em (3,0)
    await http().patch(`/tables/${tableId}/tokens/${wolfId}`).set('Cookie', master).send({ size: 6 }).expect(400)
    await http().patch(`/tables/${tableId}/tokens/${token.id}`).set('Cookie', player).send({ size: 4 }).expect(409)
    const big = await http().patch(`/tables/${tableId}/tokens/${token.id}`).set('Cookie', player).send({ size: 3 }).expect(200)
    expect(big.body).toMatchObject({ size: 3, x: 0, y: 0 })

    // O Lobo não entra em (2,2), que é da Iris 3×3
    await http().patch(`/tables/${tableId}/tokens/${wolfId}`).set('Cookie', master).send({ x: 2, y: 2 }).expect(409)
    // Uma criatura nova perto de (1,1) cai fora da área da Iris
    const imp = await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Diabrete', x: 1, y: 1 }).expect(201)
    expect(imp.body.x >= 3 || imp.body.y >= 3 || imp.body.x < 0 || imp.body.y < 0).toBe(true)
  })

  it('colocar já com tamanho (duplicar um ogro 2×2) acha lugar onde ele cabe inteiro', async () => {
    const { master, tableId } = await setup()
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Ogro', x: 10, y: 10, size: 9 }).expect(400)
    const ogre = await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Ogro', x: 10, y: 10, size: 2 }).expect(201)
    expect(ogre.body).toMatchObject({ size: 2, x: 10, y: 10 })
    const copy = await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Ogro 2', x: 11, y: 10, size: 2 }).expect(201)
    expect(copy.body.size).toBe(2)
    const a = ogre.body as { x: number; y: number }
    const b = copy.body as { x: number; y: number }
    const overlap = a.x < b.x + 2 && b.x < a.x + 2 && a.y < b.y + 2 && b.y < a.y + 2
    expect(overlap).toBe(false)
  })
})

describe('cópias de peças (duplicar e clonagem)', () => {
  it('clone de personagem: mesma ficha, nome numerado, Vida própria; o dono controla', async () => {
    const { master, player, outsider, tableId, token, profId } = await setup()
    const base = `/tables/${tableId}/tokens/${token.id}`
    await http().post(`${base}/hit`).set('Cookie', player).send({ kind: 'DANO', amount: 2 }).expect(201)
    await http().patch(base).set('Cookie', player).send({ size: 2 }).expect(200)

    const clone = (await http().post(`${base}/copy`).set('Cookie', player).expect(201)).body
    expect(clone).toMatchObject({ name: 'Iris 2', clone: true, size: 2, hp: token.maxHp - 2, ownerId: expect.any(Number) })
    expect(clone.character.id).toBe((await http().get(base.replace(/\/tokens\/\d+$/, '')).set('Cookie', player)).body.board.tokens[0].character.id)

    // O clone tem Vida própria e rola testes com a mesma ficha
    await http().post(`/tables/${tableId}/tokens/${clone.id}/hit`).set('Cookie', player).send({ kind: 'DANO', amount: 1 }).expect(201)
    const original = (await http().get(`/tables/${tableId}`).set('Cookie', player)).body.board.tokens.find((t: { id: number }) => t.id === token.id)
    expect(original.hp).toBe(token.maxHp - 2)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId: clone.id, proficiencyId: profId }).expect(201)

    // Copiar de novo numera; o Mestre também pode clonar, e quem é de fora não
    expect((await http().post(`${base}/copy`).set('Cookie', master).expect(201)).body.name).toBe('Iris 3')
    await http().post(`${base}/copy`).set('Cookie', outsider).expect(404)

    // As cópias não impedem tirar a original e colocar o personagem de novo
    await http().delete(base).set('Cookie', player).expect(204)
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', player).send({ characterId: clone.character.id, x: 20, y: 20 }).expect(201)
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', player).send({ characterId: clone.character.id, x: 30, y: 20 }).expect(409)
  })

  it('duplicar criatura: o jogador não copia peça do Mestre; a cópia nasce ao lado e não morta', async () => {
    const { master, player, tableId, wolfId } = await setup()
    const base = `/tables/${tableId}/tokens/${wolfId}`
    await http().post(`${base}/copy`).set('Cookie', player).expect(403)
    await http().post(`${base}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 99 }).expect(201)
    await http().post(`${base}/death`).set('Cookie', master).send({ dead: true }).expect(201)
    const copy = (await http().post(`${base}/copy`).set('Cookie', master).expect(201)).body
    expect(copy).toMatchObject({ name: 'Lobo 2', clone: false, dead: false, hp: 0, maxHp: 12 })
    expect(copy.x === 3 && copy.y === 0).toBe(false)
  })
})
