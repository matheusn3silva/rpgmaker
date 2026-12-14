import type { INestApplication } from '@nestjs/common'
import type { AddressInfo } from 'node:net'
import { io, type Socket } from 'socket.io-client'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, ensureClass, loginAs } from './helpers'

let app: INestApplication
let prisma: PrismaService
let url: string
const sockets: Socket[] = []
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
  await app.listen(0)
  url = `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}/tables`
})

beforeEach(() => clearDatabase(prisma))

afterEach(() => {
  for (const s of sockets.splice(0)) s.disconnect()
})

afterAll(() => app.close())

/** Conecta ao namespace /tables com o cookie de login (como o navegador faz). */
function connect(cookie?: string[]): Socket {
  const socket = io(url, {
    transports: ['websocket'],
    forceNew: true,
    extraHeaders: cookie ? { cookie: cookie.map((c) => c.split(';')[0]).join('; ') } : {},
  })
  sockets.push(socket)
  return socket
}

function next<T = unknown>(socket: Socket, event: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`sem evento ${event}`)), 3000)
    socket.once(event, (payload: T) => {
      clearTimeout(timer)
      resolve(payload)
    })
  })
}

async function watch(socket: Socket, tableId: number) {
  return (await socket.timeout(3000).emitWithAck('table:watch', { tableId })) as { ok: boolean; message?: string }
}

async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
  const rpgClass = await ensureClass(prisma)
  const character = (await http().post('/characters').set('Cookie', player).send({ name: 'Iris', race: 'Humana', classId: rpgClass.id })).body
  const token = await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ characterId: character.id, x: 0, y: 0 }).expect(201)
  return { master, player, tableId: table.id as number, tokenId: token.body.id as number }
}

describe('tempo real da Mesa (/tables)', () => {
  it('sem login, a conexão é encerrada', async () => {
    const socket = connect()
    await next(socket, 'disconnect')
    expect(socket.connected).toBe(false)
  })

  it('quem não é membro não entra na sala', async () => {
    const { tableId } = await setup()
    const outsider = await loginAs(app, prisma, 'fora@test.com')
    const socket = connect(outsider)
    await next(socket, 'connect')
    expect(await watch(socket, tableId)).toEqual({ ok: false, message: 'Mesa não encontrada' })
  })

  it('membros recebem presença e o movimento das peças', async () => {
    const { master, player, tableId, tokenId } = await setup()
    const masterSocket = connect(master)
    await next(masterSocket, 'connect')
    const presence = next<{ userIds: number[] }>(masterSocket, 'presence')
    expect(await watch(masterSocket, tableId)).toEqual({ ok: true })
    expect((await presence).userIds).toHaveLength(1)

    const moved = next<{ token: { id: number; x: number; y: number } }>(masterSocket, 'token:updated')
    await http().patch(`/tables/${tableId}/tokens/${tokenId}`).set('Cookie', player).send({ x: 4, y: 2 }).expect(200)
    expect((await moved).token).toMatchObject({ id: tokenId, x: 4, y: 2 })
  })

  it('a Vida da criatura vai só para o Mestre; o jogador recebe a peça sem ela', async () => {
    const { master, player, tableId } = await setup()
    const masterSocket = connect(master)
    const playerSocket = connect(player)
    await Promise.all([next(masterSocket, 'connect'), next(playerSocket, 'connect')])
    await watch(masterSocket, tableId)
    await watch(playerSocket, tableId)

    type Added = { token: { name: string; hp: number; maxHp: number } }
    const toMaster = next<Added>(masterSocket, 'token:added')
    const toPlayer = next<Added>(playerSocket, 'token:added')
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Lobo', maxHp: 14, x: 3, y: 3 }).expect(201)

    expect((await toMaster).token).toMatchObject({ name: 'Lobo', hp: 14, maxHp: 14 })
    expect((await toPlayer).token).toMatchObject({ name: 'Lobo', hp: 0, maxHp: 0 })
  })

  it('excluir o personagem tira a peça dele na hora para quem está com a mesa aberta', async () => {
    const { master, player, tableId, tokenId } = await setup()
    const masterSocket = connect(master)
    await next(masterSocket, 'connect')
    await watch(masterSocket, tableId)

    const removed = next<{ ids: number[] }>(masterSocket, 'token:removed')
    const token = await prisma.tableToken.findUniqueOrThrow({ where: { id: tokenId } })
    await http().delete(`/characters/${token.characterId}`).set('Cookie', player).expect(200)
    expect((await removed).ids).toEqual([tokenId])
  })

  it('ficha salva na tela do personagem: a mesa recebe a peça nova e o aviso para recarregar a Ficha', async () => {
    const { master, player, tableId, tokenId } = await setup()
    const masterSocket = connect(master)
    await next(masterSocket, 'connect')
    await watch(masterSocket, tableId)
    const { characterId } = await prisma.tableToken.findUniqueOrThrow({ where: { id: tokenId } })
    const rpgClass = await ensureClass(prisma)

    const sheet = next<{ characterId: number; fromEditor?: boolean }>(masterSocket, 'sheet:changed')
    const updated = next<{ token: { id: number; name: string; character: { level: number } } }>(masterSocket, 'token:updated')
    await http().put(`/characters/${characterId}`).set('Cookie', player).send({ name: 'Iris Vex', race: 'Humana', classId: rpgClass.id, level: 3 }).expect(200)
    expect(await sheet).toMatchObject({ characterId, fromEditor: true })
    expect((await updated).token).toMatchObject({ id: tokenId, name: 'Iris Vex', character: { level: 3 } })

    // As habilidades só aparecem na Ficha: chega o aviso dela
    const skillSheet = next(masterSocket, 'sheet:changed')
    await http().post(`/characters/${characterId}/skills`).set('Cookie', player).send({ name: 'Golpe', description: 'Um golpe' }).expect(201)
    expect(await skillSheet).toMatchObject({ characterId, fromEditor: true })
  })

  it('conteúdos: o aviso contents:changed não leva o conteúdo (cada um busca o seu)', async () => {
    const { master, player, tableId } = await setup()
    const playerSocket = connect(player)
    await next(playerSocket, 'connect')
    await watch(playerSocket, tableId)

    const changed = next<Record<string, unknown>>(playerSocket, 'contents:changed')
    await http().post(`/tables/${tableId}/contents`).set('Cookie', master).send({ title: 'Segredo do Mestre' }).expect(201)
    expect(await changed).toEqual({ tableId })
  })

  it('registro da aventura: entradas novas e apagadas chegam para todos', async () => {
    const { master, player, tableId } = await setup()
    const masterSocket = connect(master)
    await next(masterSocket, 'connect')
    await watch(masterSocket, tableId)

    const saved = next<{ entry: { id: number; title: string } }>(masterSocket, 'journal:saved')
    const created = await http().post(`/tables/${tableId}/journal`).set('Cookie', player).send({ title: 'Sessão 1', body: 'Começou.' }).expect(201)
    expect((await saved).entry).toMatchObject({ id: created.body.id, title: 'Sessão 1' })

    const removed = next<{ id: number }>(masterSocket, 'journal:removed')
    await http().delete(`/tables/${tableId}/journal/${created.body.id}`).set('Cookie', player).expect(204)
    expect((await removed).id).toBe(created.body.id)
  })

  it('cenas: o que acontece numa cena sem jogadores só chega ao Mestre; levar o jogador avisa só ele', async () => {
    const { master, player, tableId } = await setup()
    const masterSocket = connect(master)
    const playerSocket = connect(player)
    await Promise.all([next(masterSocket, 'connect'), next(playerSocket, 'connect')])
    await watch(masterSocket, tableId)
    await watch(playerSocket, tableId)

    const scene = (await http().post(`/tables/${tableId}/scenes`).set('Cookie', master).send({ name: 'Cripta' }).expect(201)).body
    let playerGotIt = false
    playerSocket.on('token:added', () => (playerGotIt = true))
    const toMaster = next<{ token: { name: string; sceneId: number } }>(masterSocket, 'token:added')
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Lobo', x: 0, y: 0, sceneId: scene.id }).expect(201)
    expect((await toMaster).token).toMatchObject({ name: 'Lobo', sceneId: scene.id })
    await new Promise((r) => setTimeout(r, 200))
    expect(playerGotIt).toBe(false)

    const playerUser = await prisma.user.findUniqueOrThrow({ where: { email: 'jogador@test.com' } })
    const taken = next<{ sceneId: number; userIds: number[] }>(playerSocket, 'scene:activated')
    await http().post(`/tables/${tableId}/scenes/${scene.id}/players`).set('Cookie', master).send({ userIds: [playerUser.id] }).expect(200)
    expect(await taken).toEqual({ sceneId: scene.id, userIds: [playerUser.id] })

    // Agora o que acontece na Cripta chega a ele…
    const toPlayer = next<{ token: { name: string } }>(playerSocket, 'token:added')
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Rato', x: 3, y: 3, sceneId: scene.id }).expect(201)
    expect((await toPlayer).token.name).toBe('Rato')
    // …e o que acontece na principal, não
    playerGotIt = false
    playerSocket.on('token:added', () => (playerGotIt = true))
    const mainAdded = next(masterSocket, 'token:added')
    await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Corvo', x: 5, y: 5 }).expect(201)
    await mainAdded
    await new Promise((r) => setTimeout(r, 200))
    expect(playerGotIt).toBe(false)

    const activated = next<{ sceneId: number; userIds: number[] }>(playerSocket, 'scene:activated')
    await http().post(`/tables/${tableId}/scenes/${scene.id}/activate`).set('Cookie', master).expect(200)
    expect(await activated).toEqual({ sceneId: scene.id, userIds: [playerUser.id] })
  })

  it('régua: quem mede aparece para os outros (não para si); soltar ou cair apaga a linha', async () => {
    const { master, player, tableId } = await setup()
    const masterSocket = connect(master)
    const playerSocket = connect(player)
    await Promise.all([next(masterSocket, 'connect'), next(playerSocket, 'connect')])
    await watch(masterSocket, tableId)
    await watch(playerSocket, tableId)
    const sceneId = (await http().get(`/tables/${tableId}`).set('Cookie', player).expect(200)).body.board.sceneId as number
    const playerUser = await prisma.user.findUniqueOrThrow({ where: { email: 'jogador@test.com' } })

    let echo = false
    playerSocket.on('ruler', () => (echo = true))
    const ruler = { sceneId, from: { x: 0.5, y: 0.5 }, to: { x: 3.5, y: 1.5 } }
    const seen = next<{ id: string; userId: number; ruler: unknown }>(masterSocket, 'ruler')
    playerSocket.emit('ruler:move', { ruler })
    expect(await seen).toEqual({ id: playerSocket.id, userId: playerUser.id, ruler })

    const released = next<{ ruler: unknown }>(masterSocket, 'ruler')
    playerSocket.emit('ruler:move', { ruler: null })
    expect((await released).ruler).toBeNull()

    // Lixo é ignorado; quem cai no meio da medida também some da tela dos outros
    playerSocket.emit('ruler:move', { ruler: { sceneId, from: { x: 'a', y: 0 }, to: { x: 1, y: 1 } } })
    const again = next<{ ruler: unknown }>(masterSocket, 'ruler')
    playerSocket.emit('ruler:move', { ruler })
    expect((await again).ruler).toEqual(ruler)
    const gone = next<{ id: string; ruler: unknown }>(masterSocket, 'ruler')
    const playerId = playerSocket.id
    playerSocket.disconnect()
    expect(await gone).toEqual({ id: playerId, userId: playerUser.id, ruler: null })
    expect(echo).toBe(false)
  })

  it('batalha: com o jogador na mesa, a iniciativa espera a rolagem dele; tudo chega para todos (combat:changed)', async () => {
    const { master, player, tableId, tokenId } = await setup()
    const playerSocket = connect(player)
    await next(playerSocket, 'connect')
    await watch(playerSocket, tableId)
    const combat = `/tables/${tableId}/combat`

    // O Mestre escolhe as peças: o pedido de rolagem chega ao jogador (rodada 0)
    const asked = next<{ combat: { round: number; rolling: boolean; entries: { tokenId: number; rolled: boolean }[] } }>(playerSocket, 'combat:changed')
    const rolling = (await http().post(combat).set('Cookie', master).send({}).expect(201)).body
    expect(rolling).toMatchObject({ round: 0, rolling: true, currentTokenId: null, entries: [{ tokenId, rolled: false }] })
    expect((await asked).combat).toMatchObject({ round: 0, rolling: true, entries: [{ tokenId, rolled: false }] })
    await http().post(`${combat}/end-turn`).set('Cookie', master).send({ tokenId }).expect(409)

    // O jogador rola: era o último, a batalha começa
    const started = next<{ combat: { round: number; currentTokenId: number } }>(playerSocket, 'combat:changed')
    const rolled = (await http().post(`${combat}/initiative`).set('Cookie', player).send({ tokenIds: [tokenId] }).expect(200)).body
    expect(rolled).toMatchObject({ round: 1, rolling: false, currentTokenId: tokenId, entries: [{ tokenId, rolled: true }] })
    expect((await started).combat).toMatchObject({ round: 1, currentTokenId: tokenId })

    const ended = next<{ combat: null }>(playerSocket, 'combat:changed')
    await http().delete(`/tables/${tableId}/combat`).set('Cookie', master).expect(204)
    expect((await ended).combat).toBeNull()
  })

  it('régua do Mestre numa cena em preparo não chega aos jogadores', async () => {
    const { master, player, tableId } = await setup()
    const masterSocket = connect(master)
    const masterTab = connect(master)
    const playerSocket = connect(player)
    await Promise.all([next(masterSocket, 'connect'), next(masterTab, 'connect'), next(playerSocket, 'connect')])
    for (const s of [masterSocket, masterTab, playerSocket]) await watch(s, tableId)
    const scene = (await http().post(`/tables/${tableId}/scenes`).set('Cookie', master).send({ name: 'Cripta' }).expect(201)).body

    let playerGotIt = false
    playerSocket.on('ruler', () => (playerGotIt = true))
    const otherTab = next<{ ruler: { sceneId: number } }>(masterTab, 'ruler')
    masterSocket.emit('ruler:move', { ruler: { sceneId: scene.id, from: { x: 0.5, y: 0.5 }, to: { x: 2.5, y: 0.5 } } })
    expect((await otherTab).ruler.sceneId).toBe(scene.id)
    await new Promise((r) => setTimeout(r, 200))
    expect(playerGotIt).toBe(false)
  })

  it('rolagens e mensagens chegam para todos pelo chat:message', async () => {
    const { master, player, tableId } = await setup()
    const masterSocket = connect(master)
    await next(masterSocket, 'connect')
    await watch(masterSocket, tableId)

    const message = next<{ message: { text: string; roll: { total: number } | null } }>(masterSocket, 'chat:message')
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ formula: '1d4', label: 'Sorte' }).expect(201)
    const received = (await message).message
    expect(received.text).toBe('Sorte')
    expect(received.roll?.total).toBeGreaterThanOrEqual(1)
  })

  it('jogador removido recebe table:closed; os outros recebem table:changed', async () => {
    const { master, player, tableId } = await setup()
    const playerSocket = connect(player)
    const masterSocket = connect(master)
    await Promise.all([next(playerSocket, 'connect'), next(masterSocket, 'connect')])
    await watch(playerSocket, tableId)
    await watch(masterSocket, tableId)

    const closed = next<{ reason: string }>(playerSocket, 'table:closed')
    const changed = next(masterSocket, 'table:changed')
    const playerUser = await prisma.user.findUniqueOrThrow({ where: { email: 'jogador@test.com' } })
    await http().delete(`/tables/${tableId}/members/${playerUser.id}`).set('Cookie', master).expect(200)

    expect(await closed).toMatchObject({ reason: 'removed' })
    await changed
  })
})
