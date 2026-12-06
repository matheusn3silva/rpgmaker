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

interface Combat {
  round: number
  turn: number
  currentTokenId: number | null
  entries: { tokenId: number; initiative: number }[]
}

/** Mestre + jogador. Iris (Iniciativa 12) é do jogador; Lobo e Corvo são criaturas do Mestre. */
async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const outsider = await loginAs(app, prisma, 'fora@test.com')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body as { id: number; inviteCode: string }
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)

  const rpgClass = await ensureClass(prisma)
  const character = (
    await http().post('/characters').set('Cookie', player).send({ name: 'Iris', race: 'Humana', classId: rpgClass.id, initiative: 12, dexterity: 14 }).expect(201)
  ).body as { id: number }
  const tokens = `/tables/${table.id}/tokens`
  const iris = (await http().post(tokens).set('Cookie', player).send({ characterId: character.id, x: 0, y: 0 }).expect(201)).body as { id: number; maxHp: number }
  const wolf = (await http().post(tokens).set('Cookie', master).send({ name: 'Lobo', maxHp: 12, x: 3, y: 0 }).expect(201)).body as { id: number }
  const crow = (await http().post(tokens).set('Cookie', master).send({ name: 'Corvo', maxHp: 4, x: 5, y: 0 }).expect(201)).body as { id: number }
  return { master, player, outsider, tableId: table.id, iris, wolfId: wolf.id, crowId: crow.id, combat: `/tables/${table.id}/combat` }
}

async function chat(tableId: number, cookie: string[]) {
  const res = await http().get(`/tables/${tableId}/messages`).set('Cookie', cookie).expect(200)
  const list = (Array.isArray(res.body) ? res.body : res.body.messages) as { text: string }[]
  return list.map((m) => m.text)
}

const order = (c: Combat) => c.entries.map((e) => e.tokenId)

describe('batalha: começar e passar a vez', () => {
  it('só o Mestre começa; a fila segue a Iniciativa da ficha; o tabuleiro mostra a batalha', async () => {
    const { master, player, outsider, tableId, iris, wolfId, crowId, combat } = await setup()
    await http().post(combat).set('Cookie', player).send({}).expect(403)
    await http().post(combat).set('Cookie', outsider).send({}).expect(404)

    const started = (await http().post(combat).set('Cookie', master).send({}).expect(201)).body as Combat
    expect(order(started)).toEqual([iris.id, wolfId, crowId])
    expect(started).toMatchObject({ round: 1, turn: 0, currentTokenId: iris.id })
    expect(started.entries[0]!.initiative).toBe(12)
    await http().post(combat).set('Cookie', master).send({}).expect(409)

    const board = (await http().get(`/tables/${tableId}`).set('Cookie', player).expect(200)).body.board
    expect(board.combat).toMatchObject({ round: 1, currentTokenId: iris.id })
    expect(await chat(tableId, player)).toContain('A batalha começou. Rodada 1: vez de Iris.')
  })

  it('quem está na vez finaliza a ação; depois do último a rodada vira sozinha', async () => {
    const { master, player, tableId, iris, wolfId, crowId, combat } = await setup()
    await http().post(combat).set('Cookie', master).send({}).expect(201)

    // Vez errada (clique atrasado) e vez de outra pessoa
    await http().post(`${combat}/end-turn`).set('Cookie', player).send({ tokenId: wolfId }).expect(409)
    let c = (await http().post(`${combat}/end-turn`).set('Cookie', player).send({ tokenId: iris.id }).expect(200)).body as Combat
    expect(c.currentTokenId).toBe(wolfId)
    await http().post(`${combat}/end-turn`).set('Cookie', player).send({ tokenId: wolfId }).expect(403)

    await http().post(`${combat}/end-turn`).set('Cookie', master).send({ tokenId: wolfId }).expect(200)
    c = (await http().post(`${combat}/end-turn`).set('Cookie', master).send({ tokenId: crowId }).expect(200)).body as Combat
    expect(c).toMatchObject({ round: 2, currentTokenId: iris.id })
    expect(await chat(tableId, master)).toContain('Rodada 2: vez de Iris.')
  })

  it('o Mestre passa a rodada (uma por clique) e termina a batalha', async () => {
    const { master, player, tableId, iris, combat } = await setup()
    await http().post(combat).set('Cookie', master).send({}).expect(201)
    await http().post(`${combat}/next-round`).set('Cookie', player).send({ round: 1 }).expect(403)
    const c = (await http().post(`${combat}/next-round`).set('Cookie', master).send({ round: 1 }).expect(200)).body as Combat
    expect(c).toMatchObject({ round: 2, currentTokenId: iris.id })
    await http().post(`${combat}/next-round`).set('Cookie', master).send({ round: 1 }).expect(409)

    await http().delete(combat).set('Cookie', player).expect(403)
    await http().delete(combat).set('Cookie', master).expect(204)
    await http().delete(combat).set('Cookie', master).expect(404)
    expect((await http().get(`/tables/${tableId}`).set('Cookie', player).expect(200)).body.board.combat).toBeNull()
    expect(await chat(tableId, player)).toContain('A batalha terminou depois de 2 rodadas.')
  })
})

describe('batalha: organizar a fila', () => {
  it('o Mestre muda a Iniciativa, reordena, tira e põe peças; a vez continua com quem estava', async () => {
    const { master, player, iris, wolfId, crowId, combat } = await setup()
    await http().post(combat).set('Cookie', master).send({ tokenIds: [iris.id, wolfId] }).expect(201)

    await http().patch(`${combat}/entries/${wolfId}`).set('Cookie', player).send({ initiative: 20 }).expect(403)
    let c = (await http().patch(`${combat}/entries/${wolfId}`).set('Cookie', master).send({ initiative: 20 }).expect(200)).body as Combat
    expect(order(c)).toEqual([wolfId, iris.id])
    expect(c.currentTokenId).toBe(iris.id)

    c = (await http().post(`${combat}/entries`).set('Cookie', master).send({ tokenId: crowId, initiative: 15 }).expect(201)).body as Combat
    expect(order(c)).toEqual([wolfId, crowId, iris.id])
    await http().post(`${combat}/entries`).set('Cookie', master).send({ tokenId: crowId }).expect(409)

    c = (await http().patch(`${combat}/entries/${iris.id}`).set('Cookie', master).send({ position: 0 }).expect(200)).body as Combat
    expect(order(c)).toEqual([iris.id, wolfId, crowId])

    // Tirar quem está na vez passa a vez adiante
    c = (await http().delete(`${combat}/entries/${iris.id}`).set('Cookie', master).expect(200)).body as Combat
    expect(c).toMatchObject({ currentTokenId: wolfId, round: 1 })
    await http().delete(`${combat}/entries/${iris.id}`).set('Cookie', master).expect(404)
  })

  it('peça que sai do tabuleiro sai da fila; peça morta tem a vez pulada', async () => {
    const { master, tableId, iris, wolfId, crowId, combat } = await setup()
    await http().post(combat).set('Cookie', master).send({}).expect(201)

    // O Lobo morre: depois da Iris, a vez vai direto para o Corvo
    await http().post(`/tables/${tableId}/tokens/${wolfId}/hit`).set('Cookie', master).send({ kind: 'DANO', amount: 50 }).expect(201)
    await http().post(`/tables/${tableId}/tokens/${wolfId}/death`).set('Cookie', master).send({ dead: true }).expect(201)
    let c = (await http().post(`${combat}/end-turn`).set('Cookie', master).send({ tokenId: iris.id }).expect(200)).body as Combat
    expect(c.currentTokenId).toBe(crowId)

    // O Corvo sai do tabuleiro na vez dele: a rodada vira e a vez volta para a Iris
    await http().delete(`/tables/${tableId}/tokens/${crowId}`).set('Cookie', master).expect(204)
    c = (await http().get(`/tables/${tableId}`).set('Cookie', master).expect(200)).body.board.combat as Combat
    expect(order(c)).toEqual([iris.id, wolfId])
    expect(c).toMatchObject({ round: 2, currentTokenId: iris.id })
  })
})

describe('batalha: efeitos por turno', () => {
  it('dano por turno no início do turno do alvo; a duração acaba no fim do último turno', async () => {
    const { master, player, tableId, iris, wolfId, crowId, combat } = await setup()
    const effects = `/tables/${tableId}/tokens/${iris.id}/effects`
    await http().post(effects).set('Cookie', player).send({ name: 'Sangrando', kind: 'DEBUFF', perTurn: -2, turns: 2 }).expect(201)
    await http().post(effects).set('Cookie', player).send({ name: 'Veneno', kind: 'DEBUFF', perTurn: -99999 }).expect(400)
    await http().post(effects).set('Cookie', player).send({ name: 'Veneno', kind: 'DEBUFF', turns: 0 }).expect(400)

    // Começa a batalha: é a vez da Iris, o sangramento age na hora
    await http().post(combat).set('Cookie', master).send({}).expect(201)
    const hp = async () => (await http().get(`/tables/${tableId}`).set('Cookie', player).expect(200)).body.board.tokens.find((t: { id: number }) => t.id === iris.id)
    expect(await hp()).toMatchObject({ hp: iris.maxHp - 2, effects: [{ name: 'Sangrando', perTurn: -2, turns: 2 }] })

    await http().post(`${combat}/end-turn`).set('Cookie', player).send({ tokenId: iris.id }).expect(200)
    expect((await hp()).effects[0].turns).toBe(1)
    await http().post(`${combat}/end-turn`).set('Cookie', master).send({ tokenId: wolfId }).expect(200)
    await http().post(`${combat}/end-turn`).set('Cookie', master).send({ tokenId: crowId }).expect(200)
    expect((await hp()).hp).toBe(iris.maxHp - 4)

    // Fim do segundo turno da Iris: o efeito acaba
    await http().post(`${combat}/end-turn`).set('Cookie', player).send({ tokenId: iris.id }).expect(200)
    expect((await hp()).effects).toEqual([])
    const messages = await chat(tableId, player)
    expect(messages).toContain('Iris: Sangrando, 2 de dano.')
    expect(messages).toContain('Iris: Sangrando acabou.')
  })

  it('na criatura (Vida secreta), o chat não conta quanto de dano', async () => {
    const { master, tableId, iris, wolfId, combat } = await setup()
    await http().post(`/tables/${tableId}/tokens/${wolfId}/effects`).set('Cookie', master).send({ name: 'Queimando', kind: 'DEBUFF', perTurn: -3 }).expect(201)
    await http().post(combat).set('Cookie', master).send({}).expect(201)
    await http().post(`${combat}/end-turn`).set('Cookie', master).send({ tokenId: iris.id }).expect(200)
    expect(await chat(tableId, master)).toContain('Lobo: Queimando.')
  })
})
