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

async function createTable(cookie: string[], body: Record<string, unknown> = { name: 'A Queda de Vael' }) {
  const res = await http().post('/tables').set('Cookie', cookie).send(body)
  expect(res.status).toBe(201)
  return res.body as { id: number; inviteCode: string }
}

/** Mestre com uma mesa + um jogador que já entrou por convite. */
async function tableWithPlayer() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const table = await createTable(master)
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
  return { master, player, table }
}

async function createCharacter(cookie: string[], name = 'Iris') {
  const rpgClass = await ensureClass(prisma)
  const res = await http().post('/characters').set('Cookie', cookie).send({ name, race: 'Humana', classId: rpgClass.id })
  expect(res.status).toBe(201)
  return res.body.id as number
}

describe('POST /tables', () => {
  it('cria a mesa com quem criou como Mestre e devolve o convite', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const res = await http().post('/tables').set('Cookie', cookie).send({ name: '  A Queda  ' })

    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      name: 'A Queda',
      myRole: 'MESTRE',
      system: { key: 'RPGMAKER', name: 'RPG Maker', testRule: 'D20_TABELA', quickRolls: [] },
    })
    expect(res.body.inviteCode).toMatch(/^[A-Z0-9]{8}$/)
    expect(res.body.members).toHaveLength(1)
    expect(res.body.members[0]).toMatchObject({ role: 'MESTRE', isMe: true })
  })

  it('exige nome', async () => {
    const cookie = await loginAs(app, prisma, 'mestre@test.com')
    const res = await http().post('/tables').set('Cookie', cookie).send({ name: '' })
    expect(res.status).toBe(400)
  })

  it('exige login', async () => {
    await http().post('/tables').send({ name: 'X' }).expect(401)
  })
})

describe('GET /tables', () => {
  it('lista só as mesas do usuário, com papel e número de membros', async () => {
    const { master, player, table } = await tableWithPlayer()
    const outsider = await loginAs(app, prisma, 'fora@test.com')

    const mine = await http().get('/tables').set('Cookie', player).expect(200)
    expect(mine.body).toEqual([expect.objectContaining({ id: table.id, role: 'JOGADOR', memberCount: 2 })])

    const masters = await http().get('/tables').set('Cookie', master).expect(200)
    expect(masters.body[0]).toMatchObject({ role: 'MESTRE' })

    const none = await http().get('/tables').set('Cookie', outsider).expect(200)
    expect(none.body).toEqual([])
  })
})

describe('POST /tables/join', () => {
  it('aceita o código em minúsculas e com hífen, e é idempotente', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const player = await loginAs(app, prisma, 'jogador@test.com')
    const table = await createTable(master)
    const messy = `${table.inviteCode.slice(0, 4)}-${table.inviteCode.slice(4)}`.toLowerCase()

    const first = await http().post('/tables/join').set('Cookie', player).send({ code: messy })
    expect(first.status).toBe(200)
    expect(first.body).toEqual({ id: table.id })
    await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)

    expect(await prisma.tableMember.count({ where: { tableId: table.id } })).toBe(2)
  })

  it('o Mestre que usa o próprio convite continua Mestre', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const table = await createTable(master)
    await http().post('/tables/join').set('Cookie', master).send({ code: table.inviteCode }).expect(200)

    const res = await http().get(`/tables/${table.id}`).set('Cookie', master).expect(200)
    expect(res.body.myRole).toBe('MESTRE')
  })

  it('código inexistente → 404', async () => {
    const player = await loginAs(app, prisma, 'jogador@test.com')
    const res = await http().post('/tables/join').set('Cookie', player).send({ code: 'ZZZZZZZZ' })
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('Convite inválido ou expirado')
  })
})

describe('GET /tables/:id', () => {
  it('jogador vê os membros mas não o código de convite', async () => {
    const { player, table } = await tableWithPlayer()
    const res = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)

    expect(res.body.myRole).toBe('JOGADOR')
    expect(res.body.inviteCode).toBeNull()
    expect(res.body.members.map((m: { role: string }) => m.role)).toEqual(['MESTRE', 'JOGADOR'])
  })

  it('quem não é membro recebe 404 (não revela a mesa)', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const outsider = await loginAs(app, prisma, 'fora@test.com')
    const table = await createTable(master)

    const res = await http().get(`/tables/${table.id}`).set('Cookie', outsider)
    expect(res.status).toBe(404)
    expect(res.body.message).toBe('Mesa não encontrada')
  })
})

describe('ações só do Mestre', () => {
  it('jogador não edita, não exclui, não troca o convite nem remove ninguém (403)', async () => {
    const { player, table } = await tableWithPlayer()
    const master = await prisma.user.findUniqueOrThrow({ where: { email: 'mestre@test.com' } })

    await http().patch(`/tables/${table.id}`).set('Cookie', player).send({ name: 'Minha' }).expect(403)
    await http().delete(`/tables/${table.id}`).set('Cookie', player).expect(403)
    await http().post(`/tables/${table.id}/invite-code`).set('Cookie', player).expect(403)
    await http().delete(`/tables/${table.id}/members/${master.id}`).set('Cookie', player).expect(403)
  })

  it('Mestre renomeia a mesa', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const table = await createTable(master)
    const res = await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ name: 'Novo nome' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ name: 'Novo nome' })
  })

  it('sistema de RPG: só o oficial, um público ou um do Mestre', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const other = await loginAs(app, prisma, 'outro@test.com')
    const table = await createTable(master)
    const otherPrivate = (await http().post('/systems').set('Cookie', other).send({ name: 'Secreto' }).expect(201)).body
    const otherPublic = (await http().post('/systems').set('Cookie', other).send({ name: 'Aberto', isPublic: true }).expect(201)).body
    const mine = (await http().post('/systems').set('Cookie', master).send({ name: 'Meu', testRule: 'D100_ABAIXO' }).expect(201)).body

    const res = await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ systemId: otherPrivate.id })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Escolha um sistema de RPG que você possa usar')
    await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ systemId: 999999 }).expect(400)

    await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ systemId: otherPublic.id }).expect(200)
    const changed = await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ systemId: mine.id }).expect(200)
    expect(changed.body.system).toMatchObject({ id: mine.id, name: 'Meu', testRule: 'D100_ABAIXO', key: null })

    // Criar já com um sistema
    const created = await createTable(master, { name: 'Outra', systemId: mine.id })
    expect((created as unknown as { system: { id: number } }).system.id).toBe(mine.id)
    await http().post('/tables').set('Cookie', master).send({ name: 'X', systemId: otherPrivate.id }).expect(400)
  })

  it('manter o sistema atual é permitido mesmo que ele tenha virado privado', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const other = await loginAs(app, prisma, 'outro@test.com')
    const shared = (await http().post('/systems').set('Cookie', other).send({ name: 'Aberto', isPublic: true }).expect(201)).body
    const table = await createTable(master, { name: 'Mesa', systemId: shared.id })
    await http().patch(`/systems/${shared.id}`).set('Cookie', other).send({ isPublic: false }).expect(200)
    await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ name: 'Renomeada', systemId: shared.id }).expect(200)
  })

  it('a lista de mesas mostra o nome do sistema', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    await createTable(master)
    const res = await http().get('/tables').set('Cookie', master).expect(200)
    expect(res.body[0].system).toEqual({ id: expect.any(Number), name: 'RPG Maker' })
  })

  it('trocar o convite invalida o código antigo, mas quem já entrou continua', async () => {
    const { master, player, table } = await tableWithPlayer()
    const res = await http().post(`/tables/${table.id}/invite-code`).set('Cookie', master).expect(200)
    expect(res.body.inviteCode).not.toBe(table.inviteCode)

    const late = await loginAs(app, prisma, 'atrasado@test.com')
    await http().post('/tables/join').set('Cookie', late).send({ code: table.inviteCode }).expect(404)
    await http().post('/tables/join').set('Cookie', late).send({ code: res.body.inviteCode }).expect(200)
    await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
  })

  it('Mestre remove um jogador, mas não a si mesmo', async () => {
    const { master, player, table } = await tableWithPlayer()
    const [me, them] = await Promise.all([
      prisma.user.findUniqueOrThrow({ where: { email: 'mestre@test.com' } }),
      prisma.user.findUniqueOrThrow({ where: { email: 'jogador@test.com' } }),
    ])

    await http().delete(`/tables/${table.id}/members/${me.id}`).set('Cookie', master).expect(400)
    const res = await http().delete(`/tables/${table.id}/members/${them.id}`).set('Cookie', master).expect(200)
    expect(res.body.members).toHaveLength(1)
    await http().get(`/tables/${table.id}`).set('Cookie', player).expect(404)
    await http().delete(`/tables/${table.id}/members/${them.id}`).set('Cookie', master).expect(404)
  })

  it('excluir a mesa remove os membros junto', async () => {
    const { master, table } = await tableWithPlayer()
    await http().delete(`/tables/${table.id}`).set('Cookie', master).expect(204)
    expect(await prisma.tableMember.count({ where: { tableId: table.id } })).toBe(0)
  })
})

describe('POST /tables/:id/leave', () => {
  it('jogador sai; Mestre não pode sair', async () => {
    const { master, player, table } = await tableWithPlayer()
    await http().post(`/tables/${table.id}/leave`).set('Cookie', master).expect(400)
    await http().post(`/tables/${table.id}/leave`).set('Cookie', player).expect(204)
    await http().get(`/tables/${table.id}`).set('Cookie', player).expect(404)
  })
})

// ── Tabuleiro (Fases 4b/4c) ─────────────────────────────────

interface Token {
  id: number
  x: number
  y: number
  ownerId: number
  name: string
  hp: number
  maxHp: number
  spark: number | null
  character: { id: number } | null
}

function place(cookie: string[], tableId: number, body: Record<string, unknown>) {
  return http().post(`/tables/${tableId}/tokens`).set('Cookie', cookie).send({ x: 0, y: 0, ...body })
}

/** Mesa com Mestre e jogador, cada um com um personagem no tabuleiro. */
async function boardWithTokens() {
  const { master, player, table } = await tableWithPlayer()
  const masterChar = await createCharacter(master, 'Vilão')
  const playerChar = await createCharacter(player, 'Iris')
  const masterToken = (await place(master, table.id, { characterId: masterChar }).expect(201)).body as Token
  const playerToken = (await place(player, table.id, { characterId: playerChar }).expect(201)).body as Token
  return { master, player, table, masterToken, playerToken, playerChar }
}

describe('tabuleiro', () => {
  it('mesa nova vem sem peças nem desenhos, com o sistema oficial', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const table = (await createTable(master)) as unknown as { board: unknown; system: { key: string } }
    expect(table.board).toMatchObject({ sceneName: 'Cena 1', tokens: [], drawings: [], background: null, showGrid: true, fog: { enabled: false, rects: [] } })
    expect(table.system.key).toBe('RPGMAKER')
  })

  it('coloca a peça (2×2) na casa pedida ou no lugar livre mais próximo', async () => {
    const { masterToken, playerToken } = await boardWithTokens()
    expect(masterToken).toMatchObject({ x: 0, y: 0, size: 2, name: 'Vilão', hp: 10, maxHp: 10 })
    expect(playerToken).toMatchObject({ x: -2, y: -2, size: 2 })
  })

  it('cada um coloca vários personagens, mas o mesmo personagem só uma vez', async () => {
    const { player, table, playerChar } = await boardWithTokens()
    const second = await createCharacter(player, 'Kael')
    await place(player, table.id, { characterId: second, x: 10, y: 10 }).expect(201)
    const again = await place(player, table.id, { characterId: playerChar })
    expect(again.status).toBe(409)
    expect(again.body.message).toBe('Esse personagem já está no tabuleiro')
  })

  it('só aceita fichas do sistema da mesa', async () => {
    const { player, table } = await tableWithPlayer()
    const system = (await http().post('/systems').set('Cookie', player).send({ name: 'Outro sistema' }).expect(201)).body as { id: number }
    const rpgClass = await ensureClass(prisma)
    const other = (
      await http().post('/characters').set('Cookie', player).send({ name: 'Forasteira', race: 'Humana', classId: rpgClass.id, systemId: system.id }).expect(201)
    ).body as { id: number }
    const res = await place(player, table.id, { characterId: other.id })
    expect(res.status).toBe(400)
    expect(res.body.message).toContain('outro sistema de RPG')
  })

  it('mesa com o sistema privado do Mestre: o jogador faz ficha dele e coloca na mesa', async () => {
    const { master, player, table } = await tableWithPlayer()
    const system = (await http().post('/systems').set('Cookie', master).send({ name: 'Caseiro do Mestre' }).expect(201)).body as { id: number }
    await http().patch(`/tables/${table.id}`).set('Cookie', master).send({ systemId: system.id }).expect(200)
    const rpgClass = await ensureClass(prisma)
    const body = { name: 'Iris', race: 'Humana', classId: rpgClass.id, systemId: system.id }
    const sheet = (await http().post('/characters').set('Cookie', player).send(body).expect(201)).body as { id: number }
    await place(player, table.id, { characterId: sheet.id }).expect(201)
    // Quem não joga nessa mesa não usa o sistema privado
    const outsider = await loginAs(app, prisma, 'fora@test.com')
    await http().post('/characters').set('Cookie', outsider).send(body).expect(400)
  })

  it('não coloca personagem de outra pessoa', async () => {
    const { master, player, table } = await tableWithPlayer()
    const othersCharacter = await createCharacter(master, 'Do Mestre')
    const res = await place(player, table.id, { characterId: othersCharacter })
    expect(res.status).toBe(404)
  })

  it('só o Mestre coloca criaturas', async () => {
    const { master, player, table } = await tableWithPlayer()
    const wolf = await place(master, table.id, { name: 'Lobo', maxHp: 14, x: -3, y: 5 })
    expect(wolf.status).toBe(201)
    expect(wolf.body).toMatchObject({ name: 'Lobo', hp: 14, maxHp: 14, spark: null, character: null, x: -3, y: 5 })

    await place(player, table.id, { name: 'Lobo' }).expect(403)
    const empty = await place(master, table.id, {})
    expect(empty.status).toBe(400)
  })

  it('a Vida da criatura não chega ao jogador (só ao Mestre)', async () => {
    const { master, player, table } = await tableWithPlayer()
    await place(master, table.id, { name: 'Lobo', maxHp: 14, x: 0, y: 0 }).expect(201)

    const asPlayer = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
    expect(asPlayer.body.board.tokens[0]).toMatchObject({ name: 'Lobo', hp: 0, maxHp: 0 })
    const asMaster = await http().get(`/tables/${table.id}`).set('Cookie', master).expect(200)
    expect(asMaster.body.board.tokens[0]).toMatchObject({ name: 'Lobo', hp: 14, maxHp: 14 })
  })

  it('jogador move a própria peça (inclusive para coordenadas negativas), mas não a dos outros', async () => {
    const { player, table, masterToken, playerToken } = await boardWithTokens()
    const res = await http().patch(`/tables/${table.id}/tokens/${playerToken.id}`).set('Cookie', player).send({ x: -50, y: 3 })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ id: playerToken.id, x: -50, y: 3 })

    await http().patch(`/tables/${table.id}/tokens/${masterToken.id}`).set('Cookie', player).send({ x: 6, y: 3 }).expect(403)
  })

  it('o Mestre move qualquer peça', async () => {
    const { master, table, playerToken } = await boardWithTokens()
    await http().patch(`/tables/${table.id}/tokens/${playerToken.id}`).set('Cookie', master).send({ x: 2, y: 2 }).expect(200)
  })

  it('recusa casa ocupada (409), x sem y (400), longe demais (400) e peça de outra mesa (404)', async () => {
    const { player, master, table, playerToken } = await boardWithTokens()
    const url = `/tables/${table.id}/tokens/${playerToken.id}`
    const occupied = await http().patch(url).set('Cookie', player).send({ x: 0, y: 0 })
    expect(occupied.status).toBe(409)
    expect(occupied.body.message).toBe('Essa casa já está ocupada')

    await http().patch(url).set('Cookie', player).send({ x: 3 }).expect(400)
    await http().patch(url).set('Cookie', player).send({ x: 99999, y: 0 }).expect(400)

    const other = await createTable(master, { name: 'Outra' })
    await http().patch(`/tables/${other.id}/tokens/${playerToken.id}`).set('Cookie', master).send({ x: 3, y: 3 }).expect(404)
  })

  it('soltar a peça no mesmo lugar não é conflito', async () => {
    const { player, table, playerToken } = await boardWithTokens()
    await http().patch(`/tables/${table.id}/tokens/${playerToken.id}`).set('Cookie', player).send({ x: playerToken.x, y: playerToken.y }).expect(200)
  })

  it('move várias peças juntas: uma entra na casa que a outra do grupo deixou', async () => {
    const { master, table, masterToken, playerToken } = await boardWithTokens()
    const res = await http()
      .post(`/tables/${table.id}/tokens/move`)
      .set('Cookie', master)
      .send({ moves: [{ id: playerToken.id, x: 0, y: 0 }, { id: masterToken.id, x: 2, y: 0 }] })
    expect(res.status).toBe(201)
    expect(res.body.map((t: Token) => [t.id, t.x, t.y])).toEqual([
      [playerToken.id, 0, 0],
      [masterToken.id, 2, 0],
    ])
  })

  it('grupo: o jogador só move as dele; casa ocupada, peça repetida ou de outra mesa recusam (nada se move)', async () => {
    const { master, player, table, masterToken, playerToken } = await boardWithTokens()
    const url = `/tables/${table.id}/tokens/move`
    await http().post(url).set('Cookie', player).send({ moves: [{ id: playerToken.id, x: 3, y: 3 }, { id: masterToken.id, x: 5, y: 3 }] }).expect(403)

    const wolf = (await place(master, table.id, { name: 'Lobo', x: 8, y: 8 }).expect(201)).body as Token
    const blocked = await http().post(url).set('Cookie', master).send({ moves: [{ id: playerToken.id, x: 2, y: 2 }, { id: masterToken.id, x: wolf.x, y: wolf.y }] })
    expect(blocked.status).toBe(409)
    expect(blocked.body.message).toBe('Essa casa já está ocupada')
    const still = await prisma.tableToken.findUniqueOrThrow({ where: { id: playerToken.id } })
    expect([still.x, still.y]).toEqual([playerToken.x, playerToken.y])

    await http().post(url).set('Cookie', master).send({ moves: [{ id: playerToken.id, x: 2, y: 2 }, { id: playerToken.id, x: 3, y: 2 }] }).expect(400)
    const other = await createTable(master, { name: 'Outra' })
    await http().post(`/tables/${other.id}/tokens/move`).set('Cookie', master).send({ moves: [{ id: playerToken.id, x: 2, y: 2 }] }).expect(404)
    await http().post(url).set('Cookie', master).send({ moves: [] }).expect(400)
  })

  it('muda a Vida e a Centelha atuais, sem passar do máximo', async () => {
    const { player, table, playerToken } = await boardWithTokens()
    const url = `/tables/${table.id}/tokens/${playerToken.id}`
    const hurt = await http().patch(url).set('Cookie', player).send({ hp: 7, spark: 0 }).expect(200)
    expect(hurt.body).toMatchObject({ hp: 7, maxHp: 10, spark: 0 })

    const healed = await http().patch(url).set('Cookie', player).send({ hp: 500 }).expect(200)
    expect(healed.body.hp).toBe(10)
    await http().patch(url).set('Cookie', player).send({ hp: -1 }).expect(400)
  })

  it('criatura não tem Centelha', async () => {
    const { master, table } = await tableWithPlayer()
    const wolf = (await place(master, table.id, { name: 'Lobo' })).body as Token
    const res = await http().patch(`/tables/${table.id}/tokens/${wolf.id}`).set('Cookie', master).send({ spark: 2 })
    expect(res.status).toBe(400)
  })

  it('tira a peça: o dono ou o Mestre', async () => {
    const { master, player, table, masterToken, playerToken } = await boardWithTokens()
    await http().delete(`/tables/${table.id}/tokens/${masterToken.id}`).set('Cookie', player).expect(403)
    await http().delete(`/tables/${table.id}/tokens/${playerToken.id}`).set('Cookie', master).expect(204)
    expect(await prisma.tableToken.count({ where: { tableId: table.id } })).toBe(1)
  })

  it('excluir o personagem tira a peça', async () => {
    const { player, table, playerChar } = await boardWithTokens()
    await http().delete(`/characters/${playerChar}`).set('Cookie', player).expect(200)
    const res = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
    expect(res.body.board.tokens).toHaveLength(1)
  })

  it('sair ou ser removido tira as peças da pessoa', async () => {
    const { player, table } = await boardWithTokens()
    await http().post(`/tables/${table.id}/leave`).set('Cookie', player).expect(204)
    expect(await prisma.tableToken.count({ where: { tableId: table.id } })).toBe(1)
  })
})

describe('mapa de fundo', () => {
  const png = () => Buffer.from('fake-png')

  it('mesa nova: sem mapa e com grade', async () => {
    const { master, table } = await tableWithPlayer()
    const res = await http().get(`/tables/${table.id}`).set('Cookie', master).expect(200)
    expect(res.body.board).toMatchObject({ background: null, showGrid: true })
  })

  it('o Mestre envia o mapa; todos o veem e a imagem é servida em /uploads', async () => {
    const { master, player, table } = await tableWithPlayer()

    const res = await http()
      .post(`/tables/${table.id}/background`)
      .set('Cookie', master)
      .attach('image', png(), { filename: 'mapa.png', contentType: 'image/png' })

    expect(res.status).toBe(200)
    expect(res.body.background).toMatchObject({ x: 0, y: 0, width: 20 })
    expect(res.body.background.url).toMatch(new RegExp(`/uploads/tables/${table.id}/scenes/\\d+/background\\.png\\?v=\\d+$`))

    const seen = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
    expect(seen.body.board.background.url).toBe(res.body.background.url)
    await http().get(new URL(res.body.background.url).pathname).expect(200)
  })

  it('ajusta posição, tamanho e grade (arredonda) e trocar a imagem mantém o ajuste', async () => {
    const { master, table } = await tableWithPlayer()
    await http().post(`/tables/${table.id}/background`).set('Cookie', master).attach('image', png(), { filename: 'a.png', contentType: 'image/png' }).expect(200)

    const res = await http()
      .patch(`/tables/${table.id}/background`)
      .set('Cookie', master)
      .send({ x: -4.256, y: 3.5, width: 42.004, showGrid: false })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ background: { x: -4.26, y: 3.5, width: 42 }, showGrid: false })

    const swapped = await http()
      .post(`/tables/${table.id}/background`)
      .set('Cookie', master)
      .attach('image', png(), { filename: 'b.webp', contentType: 'image/webp' })
    expect(swapped.body).toMatchObject({ background: { x: -4.26, y: 3.5, width: 42 }, showGrid: false })
    expect(swapped.body.background.url).toContain('background.webp')
  })

  it('tirar o mapa volta a mostrar a grade', async () => {
    const { master, table } = await tableWithPlayer()
    await http().post(`/tables/${table.id}/background`).set('Cookie', master).attach('image', png(), { filename: 'a.png', contentType: 'image/png' }).expect(200)
    await http().patch(`/tables/${table.id}/background`).set('Cookie', master).send({ showGrid: false }).expect(200)

    await http().delete(`/tables/${table.id}/background`).set('Cookie', master).expect(204)

    const res = await http().get(`/tables/${table.id}`).set('Cookie', master).expect(200)
    expect(res.body.board).toMatchObject({ background: null, showGrid: true })
  })

  it('valida arquivo, tamanho e posição', async () => {
    const { master, table } = await tableWithPlayer()
    const base = `/tables/${table.id}/background`

    const none = await http().post(base).set('Cookie', master)
    expect(none.status).toBe(400)
    expect(none.body.message).toBe('Nenhuma imagem enviada')

    const gif = await http().post(base).set('Cookie', master).attach('image', Buffer.from('GIF89a'), { filename: 'a.gif', contentType: 'image/gif' })
    expect(gif.status).toBe(400)

    expect((await http().patch(base).set('Cookie', master).send({ width: 0 })).status).toBe(400)
    expect((await http().patch(base).set('Cookie', master).send({ width: 501 })).status).toBe(400)
    expect((await http().patch(base).set('Cookie', master).send({ x: 'longe' })).status).toBe(400)
    expect((await http().patch(base).set('Cookie', master).send({ showGrid: 'sim' })).status).toBe(400)
  })

  it('só o Mestre mexe no mapa (403); quem não é membro recebe 404', async () => {
    const { player, table } = await tableWithPlayer()
    const outsider = await loginAs(app, prisma, 'fora@test.com')
    const base = `/tables/${table.id}/background`

    await http().post(base).set('Cookie', player).attach('image', png(), { filename: 'a.png', contentType: 'image/png' }).expect(403)
    await http().patch(base).set('Cookie', player).send({ x: 1 }).expect(403)
    await http().delete(base).set('Cookie', player).expect(403)
    await http().patch(base).set('Cookie', outsider).send({ x: 1 }).expect(404)
  })
})

describe('desenhos', () => {
  const line = { shape: 'line', color: '#E5484D', width: 0.1, points: [0, 0, 2.3456, 1] }

  it('qualquer membro desenha; os pontos são arredondados e a cor fica em minúsculas', async () => {
    const { player, table } = await tableWithPlayer()
    const res = await http().post(`/tables/${table.id}/drawings`).set('Cookie', player).send(line)
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ shape: 'line', color: '#e5484d', points: [0, 0, 2.35, 1] })

    const detail = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
    expect(detail.body.board.drawings).toHaveLength(1)
  })

  it('valida forma, cor e pontos', async () => {
    const { player, table } = await tableWithPlayer()
    const url = `/tables/${table.id}/drawings`
    await http().post(url).set('Cookie', player).send({ ...line, shape: 'star' }).expect(400)
    await http().post(url).set('Cookie', player).send({ ...line, color: 'red' }).expect(400)
    const bad = await http().post(url).set('Cookie', player).send({ ...line, points: [0, 0, 1, 1, 2, 2] })
    expect(bad.status).toBe(400)
    expect(bad.body.message).toMatch(/exatamente 2 pontos/)
  })

  it('apaga: o autor ou o Mestre; limpar tudo só o Mestre', async () => {
    const { master, player, table } = await tableWithPlayer()
    const url = `/tables/${table.id}/drawings`
    const mine = (await http().post(url).set('Cookie', master).send(line)).body
    const theirs = (await http().post(url).set('Cookie', player).send(line)).body

    await http().delete(`${url}/${mine.id}`).set('Cookie', player).expect(403)
    await http().delete(`${url}/${theirs.id}`).set('Cookie', player).expect(204)
    await http().delete(url).set('Cookie', player).expect(403)
    await http().delete(url).set('Cookie', master).expect(204)
    expect(await prisma.tableDrawing.count({ where: { tableId: table.id, removedAt: null } })).toBe(0)
    const detail = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
    expect(detail.body.board.drawings).toEqual([])
  })

  it('Ctrl+Z: o desenho apagado volta igual, pelo autor ou pelo Mestre', async () => {
    const { master, player, table } = await tableWithPlayer()
    const url = `/tables/${table.id}/drawings`
    const theirs = (await http().post(url).set('Cookie', player).send(line)).body
    await http().delete(`${url}/${theirs.id}`).set('Cookie', player).expect(204)

    const outsider = await loginAs(app, prisma, 'fora@test.com')
    await http().post(`${url}/${theirs.id}/restore`).set('Cookie', outsider).expect(404)
    const back = await http().post(`${url}/${theirs.id}/restore`).set('Cookie', player).expect(201)
    expect(back.body).toEqual(theirs)
    // Já voltou: não dá para devolver de novo
    await http().post(`${url}/${theirs.id}/restore`).set('Cookie', player).expect(404)

    const mine = (await http().post(url).set('Cookie', master).send(line)).body
    await http().delete(`${url}/${mine.id}`).set('Cookie', master).expect(204)
    await http().post(`${url}/${mine.id}/restore`).set('Cookie', player).expect(403)
    await http().post(`${url}/${mine.id}/restore`).set('Cookie', master).expect(201)
    const detail = await http().get(`/tables/${table.id}`).set('Cookie', player).expect(200)
    expect(detail.body.board.drawings.map((d: { id: number }) => d.id)).toEqual([theirs.id, mine.id])
  })

  it('Ctrl+Z do Mestre: desfaz o "Limpar desenhos" (só a última limpeza)', async () => {
    const { master, player, table } = await tableWithPlayer()
    const url = `/tables/${table.id}/drawings`
    const first = (await http().post(url).set('Cookie', player).send(line)).body
    await http().delete(url).set('Cookie', master).expect(204)
    const second = (await http().post(url).set('Cookie', master).send(line)).body
    await http().delete(url).set('Cookie', master).expect(204)

    await http().post(`${url}/restore`).set('Cookie', player).expect(403)
    const restored = await http().post(`${url}/restore`).set('Cookie', master).expect(201)
    expect(restored.body.map((d: { id: number }) => d.id)).toEqual([second.id])
    // A limpeza anterior saiu de vez; um desenho limpo não volta pelo "desfazer" de um só
    await http().post(`${url}/${first.id}/restore`).set('Cookie', master).expect(404)
    await http().post(`${url}/restore`).set('Cookie', master).expect(404)
  })

  it('a lixeira é esvaziada depois de uma hora', async () => {
    const { player, table } = await tableWithPlayer()
    const url = `/tables/${table.id}/drawings`
    const old = (await http().post(url).set('Cookie', player).send(line)).body
    await http().delete(`${url}/${old.id}`).set('Cookie', player).expect(204)
    await prisma.tableDrawing.update({ where: { id: old.id }, data: { removedAt: new Date(Date.now() - 2 * 60 * 60 * 1000) } })

    const recent = (await http().post(url).set('Cookie', player).send(line)).body
    await http().delete(`${url}/${recent.id}`).set('Cookie', player).expect(204)
    expect(await prisma.tableDrawing.findUnique({ where: { id: old.id } })).toBeNull()
    await http().post(`${url}/${recent.id}/restore`).set('Cookie', player).expect(201)
  })
})
