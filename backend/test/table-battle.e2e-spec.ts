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

type Outcome = 'CRITICO' | 'EXTREMO' | 'BOM' | 'NORMAL' | 'FRACASSO' | 'DESASTRE' | null

interface Combat {
  round: number
  turn: number
  rolling: boolean
  currentTokenId: number | null
  entries: { tokenId: number; rolled: boolean; roll: { natural: number; total: number; outcome: Outcome } | null }[]
}

/**
 * Mestre + jogador numa mesa de um sistema "d20 + valor" (a ordem da iniciativa fica
 * previsível): Iris (DES 200, 201–220) é do jogador; o Lobo (bestiário, DES 100, 101–120)
 * e o Corvo (avulso, DES 10, 11–30) são do Mestre. Ninguém está com a mesa aberta (sem
 * WebSocket), então o servidor rola a iniciativa de todos e a batalha começa na hora.
 */
async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const outsider = await loginAs(app, prisma, 'fora@test.com')
  const system = (await http().post('/systems').set('Cookie', master).send({ name: 'd20 + valor', testRule: 'D20_MAIS_VALOR', baseParts: ['ATRIBUTOS'] }).expect(201))
    .body as { id: number }
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId: system.id }).expect(201)).body as { id: number; inviteCode: string }
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)

  const character = (await http().post('/characters').set('Cookie', player).send({ name: 'Iris', race: 'Humana', systemId: system.id, dexterity: 200 }).expect(201))
    .body as { id: number }
  const creature = (await http().post('/creatures').set('Cookie', master).send({ name: 'Lobo', maxHp: 12, dexterity: 100 }).expect(201)).body as { id: number }
  const tokens = `/tables/${table.id}/tokens`
  const iris = (await http().post(tokens).set('Cookie', player).send({ characterId: character.id, x: 0, y: 0 }).expect(201)).body as { id: number; maxHp: number }
  const wolf = (await http().post(tokens).set('Cookie', master).send({ creatureId: creature.id, x: 3, y: 0 }).expect(201)).body as { id: number }
  const crow = (await http().post(tokens).set('Cookie', master).send({ name: 'Corvo', maxHp: 4, x: 5, y: 0 }).expect(201)).body as { id: number }
  return { master, player, outsider, tableId: table.id, iris, wolfId: wolf.id, crowId: crow.id, combat: `/tables/${table.id}/combat` }
}

async function chat(tableId: number, cookie: string[]) {
  const res = await http().get(`/tables/${tableId}/messages`).set('Cookie', cookie).expect(200)
  const list = (Array.isArray(res.body) ? res.body : res.body.messages) as { text: string }[]
  return list.map((m) => m.text)
}

const order = (c: Combat) => c.entries.map((e) => e.tokenId)

describe('batalha: iniciativa por teste', () => {
  it('só o Mestre começa; ninguém com a mesa aberta: o servidor rola por todos e a ordem sai do teste', async () => {
    const { master, player, outsider, tableId, iris, wolfId, crowId, combat } = await setup()
    await http().post(combat).set('Cookie', player).send({}).expect(403)
    await http().post(combat).set('Cookie', outsider).send({}).expect(404)

    const started = (await http().post(combat).set('Cookie', master).send({}).expect(201)).body as Combat
    expect(order(started)).toEqual([iris.id, wolfId, crowId])
    expect(started).toMatchObject({ round: 1, turn: 0, rolling: false, currentTokenId: iris.id })
    expect(started.entries.every((e) => e.rolled)).toBe(true)
    expect(started.entries[0]!.roll!.total).toBeGreaterThan(200)
    await http().post(combat).set('Cookie', master).send({}).expect(409)

    const board = (await http().get(`/tables/${tableId}`).set('Cookie', player).expect(200)).body.board
    expect(board.combat).toMatchObject({ round: 1, currentTokenId: iris.id })
    const messages = await chat(tableId, player)
    expect(messages).toContain('Rolem a iniciativa (teste de DES). A batalha começa quando todos rolarem.')
    expect(messages.filter((m) => m === 'Iniciativa (DES)')).toHaveLength(3)
    expect(messages.at(-1)).toBe('A batalha começou. Rodada 1: vez de Iris.')
  })

  it('já rolada: rolar de novo é conflito; só quem controla a peça rola; o Mestre não espera ninguém', async () => {
    const { master, player, outsider, iris, wolfId, combat } = await setup()
    await http().post(`${combat}/initiative`).set('Cookie', player).send({ tokenIds: [iris.id] }).expect(404)
    await http().post(combat).set('Cookie', master).send({}).expect(201)
    await http().post(`${combat}/initiative`).set('Cookie', player).send({ tokenIds: [iris.id] }).expect(409)
    await http().post(`${combat}/initiative`).set('Cookie', player).send({ tokenIds: [wolfId] }).expect(403)
    await http().post(`${combat}/initiative`).set('Cookie', player).send({ tokenIds: [999999] }).expect(404)
    await http().post(`${combat}/initiative`).set('Cookie', player).send({ tokenIds: [] }).expect(400)
    await http().post(`${combat}/initiative`).set('Cookie', outsider).send({ tokenIds: [iris.id] }).expect(404)
    await http().post(`${combat}/initiative/finish`).set('Cookie', player).expect(403)
    await http().post(`${combat}/initiative/finish`).set('Cookie', master).expect(409)
  })

  it('no RPG Maker: teste de DES na tabela; a fila vai do melhor nível ao pior (empate, o maior dado)', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body as { id: number }
    const tokens = `/tables/${table.id}/tokens`
    for (let i = 1; i <= 6; i++) await http().post(tokens).set('Cookie', master).send({ name: `Lobo ${i}`, maxHp: 5, x: i * 2, y: 0 }).expect(201)
    const started = (await http().post(`/tables/${table.id}/combat`).set('Cookie', master).send({}).expect(201)).body as Combat
    const levels: Outcome[] = ['DESASTRE', 'FRACASSO', 'NORMAL', 'BOM', 'EXTREMO', 'CRITICO']
    const rank = (e: Combat['entries'][number]) => levels.indexOf(e.roll!.outcome) * 100 + e.roll!.natural
    const ranks = started.entries.map(rank)
    expect(started.entries.every((e) => e.roll && levels.includes(e.roll.outcome))).toBe(true)
    expect([...ranks].sort((a, b) => b - a)).toEqual(ranks)
  })
})

describe('batalha: começar e passar a vez', () => {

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
  it('o Mestre reordena, tira e põe peças (quem entra rola a iniciativa); a vez continua com quem estava', async () => {
    const { master, player, iris, wolfId, crowId, combat } = await setup()
    await http().post(combat).set('Cookie', master).send({ tokenIds: [iris.id, crowId] }).expect(201)

    await http().patch(`${combat}/entries/${crowId}`).set('Cookie', player).send({ position: 0 }).expect(403)
    let c = (await http().patch(`${combat}/entries/${crowId}`).set('Cookie', master).send({ position: 0 }).expect(200)).body as Combat
    expect(order(c)).toEqual([crowId, iris.id])
    expect(c.currentTokenId).toBe(iris.id)

    // O Lobo entra no meio: o dono (o Mestre) não está com a mesa aberta, o servidor rola na hora
    c = (await http().post(`${combat}/entries`).set('Cookie', master).send({ tokenId: wolfId }).expect(201)).body as Combat
    expect(order(c)).toEqual([wolfId, crowId, iris.id])
    expect(c.entries[0]).toMatchObject({ rolled: true })
    expect(c.currentTokenId).toBe(iris.id)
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

describe('batalha: perde a vez', () => {
  it('a peça atordoada pula o turno sozinha; o turno pulado conta na duração', async () => {
    const { master, player, tableId, iris, wolfId, crowId, combat } = await setup()
    await http().post(`/tables/${tableId}/tokens/${wolfId}/effects`).set('Cookie', player).send({ name: 'Atordoado', kind: 'DEBUFF', turns: 1, skipTurn: true }).expect(201)
    await http().post(`/tables/${tableId}/tokens/${wolfId}/effects`).set('Cookie', player).send({ name: 'X', kind: 'DEBUFF', skipTurn: 'sim' }).expect(400)
    await http().post(combat).set('Cookie', master).send({}).expect(201)

    // A Iris termina: era a vez do Lobo, que perde a vez; a resposta já vem com o Corvo na vez
    const c = (await http().post(`${combat}/end-turn`).set('Cookie', player).send({ tokenId: iris.id }).expect(200)).body as Combat
    expect(c).toMatchObject({ round: 1, currentTokenId: crowId })
    const messages = await chat(tableId, player)
    expect(messages).toContain('Lobo perde a vez (Atordoado).')
    expect(messages).toContain('Lobo: Atordoado acabou.')

    // Na rodada seguinte, o efeito acabou e o Lobo age normalmente
    await http().post(`${combat}/end-turn`).set('Cookie', master).send({ tokenId: crowId }).expect(200)
    const next = (await http().post(`${combat}/end-turn`).set('Cookie', player).send({ tokenId: iris.id }).expect(200)).body as Combat
    expect(next).toMatchObject({ round: 2, currentTokenId: wolfId })
  })

  it('todos atordoados para sempre: pula uma volta da fila e para (sem laço)', async () => {
    const { master, player, tableId, iris, wolfId, crowId, combat } = await setup()
    for (const id of [iris.id, wolfId, crowId]) {
      await http().post(`/tables/${tableId}/tokens/${id}/effects`).set('Cookie', master).send({ name: 'Congelado', kind: 'DEBUFF', skipTurn: true }).expect(201)
    }
    const started = (await http().post(combat).set('Cookie', master).send({}).expect(201)).body as Combat
    expect(started).toMatchObject({ round: 2, currentTokenId: iris.id })
    const skips = (await chat(tableId, player)).filter((t) => t.endsWith('perde a vez (Congelado).'))
    expect(skips).toHaveLength(3)
  })
})
