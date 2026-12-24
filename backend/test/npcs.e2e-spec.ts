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

interface Npc {
  id: number
  name: string
  maxHp: number
  dexterity: number
  imageUrl: string | null
  onBoard: number
  secrets: string[]
  category: string
}

const rhys = {
  name: 'Capitão Rhys',
  occupation: 'Capitão da guarda',
  personality: 'Desconfiado',
  maxHp: 18,
  movement: 8,
  dexterity: 13,
  importance: 'IMPORTANTE',
  location: 'Porto Velho',
  appearance: 'Cicatriz no queixo',
  motivation: 'Proteger a filha',
  secrets: ['Trabalha para a Ordem', ''],
  relation: 'DESCONFIADO',
  storyRole: 'Rival',
  connections: [{ name: 'Ordem Cinzenta', nature: 'informante' }],
  hooks: [{ character: 'Iris', hook: 'conhece o pai dela' }],
  arc: 'Vira aliado se salvarem a filha',
  notes: 'Mente sobre o nome',
  physicalDefense: 12,
  supernaturalDefense: 6,
  hitValue: 13,
  attacks: [{ name: 'Sabre', hit: null, damage: '1d8', effect: '' }],
  pulses: 2,
  emberPulses: 1,
  abilities: [{ name: 'Ordem de ataque', hit: null, effect: 'Os guardas atacam', cost: 1, upgradeCost: 1, upgrade: 'Atacam duas vezes' }],
}

async function createNpc(cookie: string[], body: Record<string, unknown> = rhys) {
  const res = await http().post('/npcs').set('Cookie', cookie).send(body)
  expect(res.status).toBe(201)
  return res.body as Npc
}

/** Mestre com uma mesa + um jogador que já entrou por convite. */
async function tableWithPlayer() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Vael' }).expect(201)).body as { id: number; inviteCode: string }
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
  return { master, player, table }
}

describe('NPCs do Mestre', () => {
  it('cria com a ficha de NPC completa; a ficha volta normalizada', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const npc = await createNpc(cookie)
    expect(npc).toMatchObject({
      ...rhys,
      secrets: ['Trabalha para a Ordem'],
      imageUrl: null,
      world: null,
      onBoard: 0,
    })
  })

  it('padrões: Secundário, Vida 10, DES 10, Movimento em branco', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const npc = await createNpc(cookie, { name: '  Velho Tomé  ' })
    expect(npc).toMatchObject({ name: 'Velho Tomé', importance: 'SECUNDARIO', relation: 'DESCONHECIDA', maxHp: 10, dexterity: 10, movement: null, occupation: '', category: 'NEUTRO' })
  })

  it('categoria: Vilão, Aliado ou Neutro; a edição sem ela mantém a atual', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const npc = await createNpc(cookie, { name: 'Morgana', category: 'VILAO' })
    expect(npc.category).toBe('VILAO')

    const kept = await http().patch(`/npcs/${npc.id}`).set('Cookie', cookie).send({ maxHp: 30 }).expect(200)
    expect(kept.body.category).toBe('VILAO')
    const ally = await http().patch(`/npcs/${npc.id}`).set('Cookie', cookie).send({ category: 'ALIADO' }).expect(200)
    expect(ally.body.category).toBe('ALIADO')

    const bad = await http().patch(`/npcs/${npc.id}`).set('Cookie', cookie).send({ category: 'HEROI' }).expect(400)
    expect(bad.body.message).toContain('Vilão, Aliado ou Neutro')
  })

  it('lista por nome, edita só o que veio e exclui', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const npc = await createNpc(cookie)
    await createNpc(cookie, { name: 'Ana' })
    const list = await http().get('/npcs').set('Cookie', cookie).expect(200)
    expect(list.body.map((n: Npc) => n.name)).toEqual(['Ana', 'Capitão Rhys'])

    const edited = await http().patch(`/npcs/${npc.id}`).set('Cookie', cookie).send({ maxHp: 25, notes: 'Sabe do mapa' }).expect(200)
    expect(edited.body).toMatchObject({ maxHp: 25, notes: 'Sabe do mapa', dexterity: 13, location: 'Porto Velho', storyRole: 'Rival' })

    // Virar Secundário descarta o que é só do Importante
    const secondary = await http().patch(`/npcs/${npc.id}`).set('Cookie', cookie).send({ importance: 'SECUNDARIO' }).expect(200)
    expect(secondary.body).toMatchObject({ importance: 'SECUNDARIO', storyRole: '', connections: [], hooks: [], arc: '', secrets: ['Trabalha para a Ordem'] })

    await http().delete(`/npcs/${npc.id}`).set('Cookie', cookie).expect(204)
    expect((await http().get('/npcs').set('Cookie', cookie)).body).toHaveLength(1)
  })

  it('cada um só vê e mexe nos próprios NPCs (404 para os dos outros)', async () => {
    const owner = await loginAs(app, prisma, 'mestre@test.com')
    const other = await loginAs(app, prisma, 'outro@test.com')
    const npc = await createNpc(owner)

    expect((await http().get('/npcs').set('Cookie', other)).body).toEqual([])
    await http().get(`/npcs/${npc.id}`).set('Cookie', other).expect(404)
    await http().patch(`/npcs/${npc.id}`).set('Cookie', other).send({ name: 'X' }).expect(404)
    await http().delete(`/npcs/${npc.id}`).set('Cookie', other).expect(404)
    await http().delete(`/npcs/${npc.id}/image`).set('Cookie', other).expect(404)
    await http().get('/npcs').expect(401)
  })

  it('valida nome, Vida, DES, relação e segredos', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const bad = [
      { name: '' },
      { name: 'x'.repeat(51) },
      { name: 'Tomé', maxHp: 0 },
      { name: 'Tomé', dexterity: -1 },
      { name: 'Tomé', movement: 1000 },
      { name: 'Tomé', relation: 'AMIGO' },
      { name: 'Tomé', importance: 'CHEFE' },
      { name: 'Tomé', secrets: Array(6).fill('x') },
      { name: 'Tomé', notes: 'x'.repeat(5001) },
      { name: 'Tomé', physicalDefense: -1 },
      { name: 'Tomé', pulses: 1 },
      { name: 'Tomé', emberPulses: 3 },
      { name: 'Tomé', abilities: Array(4).fill({ name: 'x', effect: '' }) },
    ]
    for (const body of bad) expect((await http().post('/npcs').set('Cookie', cookie).send(body)).status).toBe(400)
  })

  it('o mundo do NPC: só um mundo seu', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const other = await loginAs(app, prisma, 'outro@test.com')
    const mine = (await http().post('/worlds').set('Cookie', cookie).send({ name: 'Vael' }).expect(201)).body as { id: number }
    const theirs = (await http().post('/worlds').set('Cookie', other).send({ name: 'Outro' }).expect(201)).body as { id: number }
    const npc = await createNpc(cookie, { name: 'Tomé', worldId: mine.id })
    expect(npc).toMatchObject({ world: { id: mine.id, name: 'Vael' } })
    expect((await http().post('/npcs').set('Cookie', cookie).send({ name: 'X', worldId: theirs.id })).status).toBeGreaterThanOrEqual(400)
    const out = await http().patch(`/npcs/${npc.id}`).set('Cookie', cookie).send({ worldId: null }).expect(200)
    expect(out.body.world).toBeNull()
  })

  it('imagem: envia, aparece no NPC e é servida; dá para tirar', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const npc = await createNpc(cookie)
    const res = await http()
      .post(`/npcs/${npc.id}/image`)
      .set('Cookie', cookie)
      .attach('image', Buffer.from('fake-png'), { filename: 'rhys.png', contentType: 'image/png' })
    expect(res.status).toBe(200)
    expect(res.body.imageUrl).toMatch(/\/uploads\/npcs\/\d+\/\d+\/image\.png\?v=\d+$/)
    await http().get(new URL(res.body.imageUrl).pathname).expect(200)
    const removed = await http().delete(`/npcs/${npc.id}/image`).set('Cookie', cookie).expect(200)
    expect(removed.body.imageUrl).toBeNull()
  })
})

describe('NPCs na mesa', () => {
  it('o Mestre coloca um NPC: nome, Vida e DES copiados; o jogador não vê a ficha nem a Vida', async () => {
    const { master, player, table } = await tableWithPlayer()
    const npc = await createNpc(master)

    const placed = await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ npcId: npc.id, x: 2, y: 3 })
    expect(placed.status).toBe(201)
    expect(placed.body).toMatchObject({ name: 'Capitão Rhys', maxHp: 18, hp: 18, character: null, creature: null, npc: { id: npc.id, imageUrl: null } })
    expect(JSON.stringify(placed.body)).not.toContain('Trabalha para a Ordem')

    const token = await prisma.tableToken.findUniqueOrThrow({ where: { id: placed.body.id } })
    expect(token.dexterity).toBe(13)

    const seen = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
    expect(JSON.stringify(seen.body)).not.toContain('Trabalha para a Ordem')
    expect(seen.body.board.tokens[0]).toMatchObject({ name: 'Capitão Rhys', hp: 0, maxHp: 0 })
    // A peça de NPC não é ficha de personagem: a rota /sheet não abre
    await http().get(`/tables/${table.id}/tokens/${placed.body.id}/sheet`).set('Cookie', master).expect(404)
    expect((await http().get('/npcs').set('Cookie', master)).body[0].onBoard).toBe(1)
  })

  it('NPC Importante com Pulso: a peça conta os Pulsos e os Pulsos de Brasa usados', async () => {
    const { master, player, table } = await tableWithPlayer()
    const npc = await createNpc(master)
    const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ npcId: npc.id, x: 0, y: 0 }).expect(201)).body
    expect(token).toMatchObject({ pulses: { used: 0, max: 2 }, emberPulses: { used: 0, max: 1 } })
    const used = await http().patch(`/tables/${table.id}/tokens/${token.id}`).set('Cookie', master).send({ pulsesUsed: 5, emberPulsesUsed: 1 }).expect(200)
    expect(used.body).toMatchObject({ pulses: { used: 2, max: 2 }, emberPulses: { used: 1, max: 1 } })
    await http().patch(`/tables/${table.id}/tokens/${token.id}`).set('Cookie', player).send({ pulsesUsed: 0 }).expect(403)
    // O NPC Secundário não tem Pulso
    const secondary = await createNpc(master, { name: 'Tomé' })
    const plain = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ npcId: secondary.id, x: 2, y: 0 }).expect(201)).body
    expect(plain.pulses).toBeNull()
    await http().patch(`/tables/${table.id}/tokens/${plain.id}`).set('Cookie', master).send({ pulsesUsed: 1 }).expect(400)
  })

  it('não coloca NPC de outra pessoa (404) e jogador não coloca NPCs (403)', async () => {
    const { master, player, table } = await tableWithPlayer()
    const playersNpc = await createNpc(player, { name: 'Gato' })
    await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ npcId: playersNpc.id, x: 0, y: 0 }).expect(404)
    await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ npcId: playersNpc.id, x: 0, y: 0 }).expect(403)
    await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ npcId: 'rhys', x: 0, y: 0 }).expect(400)
  })

  it('NPC de outro mundo não entra na mesa do mundo', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const vael = (await http().post('/worlds').set('Cookie', master).send({ name: 'Vael' }).expect(201)).body as { id: number }
    const other = (await http().post('/worlds').set('Cookie', master).send({ name: 'Outro' }).expect(201)).body as { id: number }
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', worldId: vael.id }).expect(201)).body as { id: number }
    const outsider = await createNpc(master, { name: 'Forasteiro', worldId: other.id })
    const local = await createNpc(master, { name: 'Local', worldId: vael.id })
    const res = await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ npcId: outsider.id, x: 0, y: 0 })
    expect(res.status).toBe(400)
    expect(res.body.message).toContain('NPC')
    await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ npcId: local.id, x: 0, y: 0 }).expect(201)
  })

  it('a cópia da peça continua ligada ao NPC; excluir o NPC deixa as peças (sem a imagem)', async () => {
    const { master, table } = await tableWithPlayer()
    const npc = await createNpc(master)
    const placed = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ npcId: npc.id, x: 0, y: 0 }).expect(201)).body as { id: number }
    const copy = await http().post(`/tables/${table.id}/tokens/${placed.id}/copy`).set('Cookie', master).expect(201)
    expect(copy.body).toMatchObject({ name: 'Capitão Rhys 2', npc: { id: npc.id }, clone: false })

    await http().delete(`/npcs/${npc.id}`).set('Cookie', master).expect(204)
    const after = await http().get(`/tables/${table.id}`).set('Cookie', master)
    expect(after.body.board.tokens.map((t: { name: string; npc: unknown }) => [t.name, t.npc])).toEqual([
      ['Capitão Rhys', null],
      ['Capitão Rhys 2', null],
    ])
  })
})
