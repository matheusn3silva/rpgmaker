import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, loginAs } from './helpers'

/**
 * Listas da ficha do sistema (Fase 6b): linhas repetidas com as colunas do dono (Armas: Nome,
 * Dano, Alcance). A coluna Rolagem guarda os dados de cada linha, que a mesa rola no chat.
 */
let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

const ARMAS = {
  id: 'armas',
  label: 'Armas',
  type: 'LISTA',
  columns: [
    { id: 'nome', label: 'Nome', type: 'TEXTO' },
    { id: 'dano', label: 'Dano', type: 'ROLAGEM' },
    { id: 'alc', label: 'Alcance', type: 'NUMERO' },
  ],
}

async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const system = (
    await http()
      .post('/systems')
      .set('Cookie', master)
      .send({ name: 'Fantasia', sheetFields: [{ id: 'agi', label: 'Agilidade (AGI)', type: 'ATRIBUTO' }, ARMAS], npcFields: [ARMAS] })
      .expect(201)
  ).body as { id: number; sheetFields: unknown[] }
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId: system.id }).expect(201)).body as { id: number }
  return { master, system, tableId: table.id }
}

describe('Listas', () => {
  it('o sistema guarda as colunas; lista sem coluna = 400', async () => {
    const { master, system } = await setup()
    expect(system.sheetFields).toEqual([{ id: 'agi', label: 'Agilidade (AGI)', type: 'ATRIBUTO' }, ARMAS])
    const bad = await http()
      .patch(`/systems/${system.id}`)
      .set('Cookie', master)
      .send({ sheetFields: [{ label: 'Magias', type: 'LISTA', columns: [] }] })
      .expect(400)
    expect(bad.body.message).toBe('Magias: crie pelo menos uma coluna')
  })

  it('a ficha guarda as linhas conferidas; rolagem errada numa linha = 400', async () => {
    const { master, system } = await setup()
    const created = await http()
      .post('/characters')
      .set('Cookie', master)
      .send({
        name: 'Iris',
        race: 'Humana',
        systemId: system.id,
        systemSheet: { agi: 14, armas: [{ nome: ' Espada ', dano: '1d8 + {AGI}', alc: 1 }, { nome: '' }] },
      })
      .expect(201)
    const detail = await http().get(`/characters/${created.body.id}`).set('Cookie', master).expect(200)
    expect(detail.body.systemSheet).toEqual({ agi: 14, armas: [{ nome: 'Espada', dano: '1d8 + {AGI}', alc: 1 }] })

    const put = (armas: unknown) =>
      http().put(`/characters/${created.body.id}`).set('Cookie', master).send({ name: 'Iris', race: 'Humana', systemSheet: { armas } })
    expect((await put([{ nome: 'Arco', dano: '1d6 + {Sorte}' }]).expect(400)).body.message).toBe('Armas (linha 1, Dano): não achei o campo {Sorte}')
    expect((await put([{ alc: 'longe' }]).expect(400)).body.message).toBe('Armas: digite um número em Alcance')
  })

  it('na mesa, cada linha rola a sua coluna Rolagem (personagem e NPC)', async () => {
    const { master, system, tableId } = await setup()
    const character = await http()
      .post('/characters')
      .set('Cookie', master)
      .send({ name: 'Iris', race: 'Humana', systemId: system.id, systemSheet: { agi: 14, armas: [{ nome: 'Espada', dano: '1d8 + {AGI}' }, { dano: '2d6' }] } })
      .expect(201)
    const token = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ characterId: character.body.id, x: 0, y: 0 }).expect(201))
      .body as { id: number }
    const roll = (tokenId: number, body: object) => http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId, sheetField: 'armas', ...body })

    const sword = await roll(token.id, { listRow: 0, listColumn: 'dano' }).expect(201)
    expect(sword.body).toMatchObject({ text: 'Espada · Dano', characterName: 'Iris', roll: { formula: '1d8+14' } })
    expect((await roll(token.id, { listRow: 1, listColumn: 'dano' }).expect(201)).body.text).toBe('Armas 2 · Dano')
    await roll(token.id, { listRow: 5, listColumn: 'dano' }).expect(404)
    await roll(token.id, { listRow: 0, listColumn: 'nome' }).expect(404)
    await roll(token.id, {}).expect(404)

    const npc = (await http().post('/npcs').set('Cookie', master).send({ name: 'Sombra', systemId: system.id, systemSheet: { armas: [{ nome: 'Adaga', dano: '1d4' }] } }).expect(201))
      .body as { id: number }
    const npcToken = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ npcId: npc.id, x: 1, y: 0 }).expect(201)).body as { id: number }
    expect((await roll(npcToken.id, { listRow: 0, listColumn: 'dano' }).expect(201)).body).toMatchObject({ text: 'Adaga · Dano', roll: { formula: '1d4' } })
  })
})
