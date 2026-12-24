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

interface Creature {
  id: number
  name: string
  maxHp: number
  notes: string
  imageUrl: string | null
  onBoard: number
}

async function createCreature(cookie: string[], body: Record<string, unknown> = { name: 'Lobo Cinzento', maxHp: 14, notes: 'Mordida 1d6' }) {
  const res = await http().post('/creatures').set('Cookie', cookie).send(body)
  expect(res.status).toBe(201)
  return res.body as Creature
}

/** Mestre com uma mesa + um jogador que já entrou por convite. */
async function tableWithPlayer() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Vael' }).expect(201)).body as { id: number; inviteCode: string }
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
  return { master, player, table }
}

describe('bestiário', () => {
  it('cria, lista por nome, edita e exclui as próprias criaturas', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const wolf = await createCreature(cookie)
    await createCreature(cookie, { name: '  Aranha  ' })

    // Monstro comum não tem Notas do Mestre (só o Chefão, como nos PDFs)
    expect(wolf).toMatchObject({ name: 'Lobo Cinzento', maxHp: 14, dexterity: 10, notes: '', imageUrl: null, onBoard: 0 })

    const list = await http().get('/creatures').set('Cookie', cookie).expect(200)
    expect(list.body.map((c: Creature) => c.name)).toEqual(['Aranha', 'Lobo Cinzento'])
    expect(list.body[0].maxHp).toBe(10) // Vida padrão

    const edited = await http().patch(`/creatures/${wolf.id}`).set('Cookie', cookie).send({ maxHp: 20, dexterity: 15 }).expect(200)
    expect(edited.body).toMatchObject({ name: 'Lobo Cinzento', maxHp: 20, dexterity: 15 })
    await http().patch(`/creatures/${wolf.id}`).set('Cookie', cookie).send({ dexterity: -1 }).expect(400)

    await http().delete(`/creatures/${wolf.id}`).set('Cookie', cookie).expect(204)
    expect((await http().get('/creatures').set('Cookie', cookie)).body).toHaveLength(1)
  })

  it('cada um só vê e mexe no próprio bestiário (404 para o dos outros)', async () => {
    const owner = await loginAs(app, prisma, 'mestre@test.com')
    const other = await loginAs(app, prisma, 'outro@test.com')
    const wolf = await createCreature(owner, { name: 'Lobo Cinzento', kind: 'CHEFE', notes: 'Mordida 1d6' })

    expect((await http().get('/creatures').set('Cookie', other)).body).toEqual([])
    await http().get(`/creatures/${wolf.id}`).set('Cookie', other).expect(404)
    expect((await http().get(`/creatures/${wolf.id}`).set('Cookie', owner).expect(200)).body.notes).toBe('Mordida 1d6')
    await http().patch(`/creatures/${wolf.id}`).set('Cookie', other).send({ name: 'X' }).expect(404)
    await http().delete(`/creatures/${wolf.id}`).set('Cookie', other).expect(404)
    await http().delete(`/creatures/${wolf.id}/image`).set('Cookie', other).expect(404)
  })

  it('valida nome, Vida e anotações; exige login', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    expect((await http().post('/creatures').set('Cookie', cookie).send({ name: '' })).status).toBe(400)
    expect((await http().post('/creatures').set('Cookie', cookie).send({ name: 'x'.repeat(51) })).status).toBe(400)
    expect((await http().post('/creatures').set('Cookie', cookie).send({ name: 'Lobo', maxHp: 0 })).status).toBe(400)
    expect((await http().post('/creatures').set('Cookie', cookie).send({ name: 'Lobo', notes: 'x'.repeat(5001) })).status).toBe(400)
    await http().get('/creatures').expect(401)
  })

  it('limite de 200 criaturas por pessoa', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const owner = await prisma.user.findFirstOrThrow({ where: { email: 'mestre@test.com' } })
    await prisma.creature.createMany({ data: Array.from({ length: 200 }, (_, i) => ({ ownerId: owner.id, name: `C${i}` })) })

    const res = await http().post('/creatures').set('Cookie', cookie).send({ name: 'Mais uma' })
    expect(res.status).toBe(400)
    expect(res.body.message).toContain('200')
  })

  it('imagem: envia, aparece na criatura e é servida; dá para tirar', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const wolf = await createCreature(cookie)

    const res = await http()
      .post(`/creatures/${wolf.id}/image`)
      .set('Cookie', cookie)
      .attach('image', Buffer.from('fake-png'), { filename: 'lobo.png', contentType: 'image/png' })
    expect(res.status).toBe(200)
    expect(res.body.imageUrl).toMatch(/\/uploads\/creatures\/\d+\/\d+\/image\.png\?v=\d+$/)
    await http().get(new URL(res.body.imageUrl).pathname).expect(200)

    const gif = await http()
      .post(`/creatures/${wolf.id}/image`)
      .set('Cookie', cookie)
      .attach('image', Buffer.from('GIF89a'), { filename: 'a.gif', contentType: 'image/gif' })
    expect(gif.status).toBe(400)

    const removed = await http().delete(`/creatures/${wolf.id}/image`).set('Cookie', cookie).expect(200)
    expect(removed.body.imageUrl).toBeNull()
  })
})

describe('bestiário na mesa', () => {
  it('o Mestre coloca uma criatura do bestiário: nome e Vida copiados, sem as anotações', async () => {
    const { master, player, table } = await tableWithPlayer()
    const wolf = await createCreature(master)

    const placed = await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ creatureId: wolf.id, x: 2, y: 3 })
    expect(placed.status).toBe(201)
    expect(placed.body).toMatchObject({ name: 'Lobo Cinzento', maxHp: 14, hp: 14, character: null, creature: { id: wolf.id, imageUrl: null } })
    expect(JSON.stringify(placed.body)).not.toContain('Mordida')

    // Numerada e com outra Vida
    const second = await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ creatureId: wolf.id, name: 'Lobo Cinzento 2', maxHp: 9, x: 2, y: 3 })
    expect(second.body).toMatchObject({ name: 'Lobo Cinzento 2', maxHp: 9 })

    const seen = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
    expect(JSON.stringify(seen.body)).not.toContain('Mordida')
    expect((await http().get('/creatures').set('Cookie', master)).body[0].onBoard).toBe(2)
  })

  it('não coloca criatura de outra pessoa (404) e jogador não coloca criaturas (403)', async () => {
    const { master, player, table } = await tableWithPlayer()
    const playersCreature = await createCreature(player, { name: 'Gato' })
    const wolf = await createCreature(master)

    await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ creatureId: playersCreature.id, x: 0, y: 0 }).expect(404)
    await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ creatureId: playersCreature.id, x: 0, y: 0 }).expect(403)
    await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ creatureId: 'lobo', x: 0, y: 0 }).expect(400)
    await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ creatureId: wolf.id, x: 0, y: 0 }).expect(201)
  })

  it('a imagem da criatura aparece na peça; excluir a criatura deixa a peça sem imagem', async () => {
    const { master, table } = await tableWithPlayer()
    const wolf = await createCreature(master)
    await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ creatureId: wolf.id, x: 0, y: 0 }).expect(201)
    await http()
      .post(`/creatures/${wolf.id}/image`)
      .set('Cookie', master)
      .attach('image', Buffer.from('fake-png'), { filename: 'lobo.png', contentType: 'image/png' })
      .expect(200)

    const withImage = await http().get(`/tables/${table.id}`).set('Cookie', master)
    expect(withImage.body.board.tokens[0].creature.imageUrl).toContain('/uploads/creatures/')

    await http().delete(`/creatures/${wolf.id}`).set('Cookie', master).expect(204)
    const after = await http().get(`/tables/${table.id}`).set('Cookie', master)
    expect(after.body.board.tokens[0]).toMatchObject({ name: 'Lobo Cinzento', maxHp: 14, creature: null })
  })

  it('criatura avulsa (sem bestiário) continua funcionando', async () => {
    const { master, table } = await tableWithPlayer()
    const res = await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ name: 'Bandido', maxHp: 8, x: 0, y: 0 })
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ name: 'Bandido', creature: null })
  })
})

describe('fichas do bestiário', () => {
  const boss = {
    name: 'Rei Cinzento',
    kind: 'CHEFE',
    maxHp: 80,
    description: 'Senhor da torre',
    storyRole: 'Vilão do arco 1',
    physicalDefense: 15,
    supernaturalDefense: 9,
    movement: 8,
    hitValue: 12,
    pulses: 3,
    emberPulses: 1,
    attacks: [{ name: 'Garra', hit: 14, damage: '1d8+2', effect: 'Sangramento' }],
    abilities: [{ name: 'Grito', hit: null, effect: 'Medo por 2 turnos', cost: 2, upgradeCost: 1, upgrade: 'Medo em todos a 3 casas' }],
    effects: [{ name: 'Medo', text: 'Alvo foge por 2 turnos, resistido por Psicologia' }],
    notes: 'Fase 2 com metade da Vida',
  }

  it('cria um Chefão com a ficha completa (como no PDF de Chefões)', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const created = await createCreature(cookie, boss)
    expect(created).toMatchObject({ ...boss, onBoard: 0 })
    // Sem Centelha nem Brasa (decisão do autor em 2026-12-24)
    expect(created).not.toHaveProperty('spark')
    expect(created).not.toHaveProperty('defense')
  })

  it('trocar para Mini-chefe ou Monstro descarta o que o tipo não tem', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const created = await createCreature(cookie, boss)
    const mini = (await http().patch(`/creatures/${created.id}`).set('Cookie', cookie).send({ kind: 'MINI_CHEFE' }).expect(200)).body
    // As Notas do Mestre só ficam no Chefão; a habilidade do Mini-chefe custa 1 Pulso e não tem aprimoramento
    expect(mini).toMatchObject({ kind: 'MINI_CHEFE', pulses: 1, emberPulses: 0, storyRole: '', notes: '' })
    expect(mini.abilities).toEqual([{ name: 'Grito', hit: null, effect: 'Medo por 2 turnos', cost: 1, upgradeCost: 0, upgrade: '' }])
    expect(mini.attacks).toHaveLength(1)
    expect((await prisma.creature.findUniqueOrThrow({ where: { id: created.id } })).notes).toBe('')

    const monster = (await http().patch(`/creatures/${created.id}`).set('Cookie', cookie).send({ kind: 'MONSTRO' }).expect(200)).body
    expect(monster).toMatchObject({ kind: 'MONSTRO', pulses: 0, abilities: [] })
    // Sem tipo, a criatura é Monstro comum
    expect(await createCreature(cookie, { name: 'Rato' })).toMatchObject({ kind: 'MONSTRO', pulses: 0, attacks: [], effects: [] })
  })

  it('valida tipo, ataques e habilidades', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    await http().post('/creatures').set('Cookie', cookie).send({ name: 'X', kind: 'DRAGAO' }).expect(400)
    await http().post('/creatures').set('Cookie', cookie).send({ name: 'X', attacks: [{ name: 'Garra' }] }).expect(400)
    await http().post('/creatures').set('Cookie', cookie).send({ name: 'X', abilities: [{ name: 'a', effect: '', cost: 9 }] }).expect(400)
    await http().post('/creatures').set('Cookie', cookie).send({ name: 'X', physicalDefense: -1 }).expect(400)
    await http().post('/creatures').set('Cookie', cookie).send({ name: 'X', hitValue: 1000 }).expect(400)
    await http().post('/creatures').set('Cookie', cookie).send({ name: 'X', attacks: [{ name: 'Garra', hit: 'muito', damage: '', effect: '' }] }).expect(400)
    await http().post('/creatures').set('Cookie', cookie).send({ name: 'X', attacks: 'garra' }).expect(400)
  })

  it('na mesa, o Mestre marca os Pulsos usados (até o máximo da criatura)', async () => {
    const { master, player, table } = await tableWithPlayer()
    const created = await createCreature(master, boss)
    const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ creatureId: created.id, x: 0, y: 0 }).expect(201)).body
    expect(token).toMatchObject({ pulses: { used: 0, max: 3 }, emberPulses: { used: 0, max: 1 } })
    // A ficha (ataques, notas) não vai para o tabuleiro
    expect(token.creature).toEqual({ id: created.id, imageUrl: null })

    const used = await http().patch(`/tables/${table.id}/tokens/${token.id}`).set('Cookie', master).send({ pulsesUsed: 9, emberPulsesUsed: 1 }).expect(200)
    expect(used.body).toMatchObject({ pulses: { used: 3, max: 3 }, emberPulses: { used: 1, max: 1 } })
    await http().patch(`/tables/${table.id}/tokens/${token.id}`).set('Cookie', player).send({ pulsesUsed: 0 }).expect(403)

    const loose = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ name: 'Lobo', x: 2, y: 0 }).expect(201)).body
    expect(loose.pulses).toBeNull()
    await http().patch(`/tables/${table.id}/tokens/${loose.id}`).set('Cookie', master).send({ pulsesUsed: 1 }).expect(400)
  })
})
