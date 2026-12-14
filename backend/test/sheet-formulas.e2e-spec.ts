import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, loginAs } from './helpers'

/**
 * Campos com fórmula da ficha do sistema (Fase 6b): Calculado (uma conta com outros campos) e
 * Rolagem (dados com campos, que a mesa rola no chat). As fórmulas são conferidas ao salvar.
 */
let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

const FIELDS = [
  { id: 'agi', label: 'Agilidade (AGI)', type: 'ATRIBUTO' },
  { id: 'mod', label: 'Mod. Agilidade', type: 'CALCULADO', formula: '({AGI} - 10) / 2' },
  { id: 'atq', label: 'Ataque', type: 'ROLAGEM', formula: '1d20 + {Mod. Agilidade}' },
  { id: 'soco', label: 'Soco', type: 'ROLAGEM', formula: '1d4 + {FOR}' },
]

async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const system = (await http().post('/systems').set('Cookie', master).send({ name: 'Fantasia', sheetFields: FIELDS, npcFields: FIELDS.slice(0, 3) }).expect(201))
    .body as { id: number; sheetFields: unknown[] }
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId: system.id }).expect(201)).body as { id: number }
  return { master, system, tableId: table.id }
}

describe('Calculado e Rolagem', () => {
  it('o sistema guarda as fórmulas; fórmula errada, campo que não existe ou {FOR} sem os Atributos = 400', async () => {
    const { master, system } = await setup()
    expect(system.sheetFields).toEqual(FIELDS)

    const patch = (body: object) => http().patch(`/systems/${system.id}`).set('Cookie', master).send(body)
    expect((await patch({ sheetFields: [{ label: 'X', type: 'CALCULADO', formula: '({AGI} - 10' }] }).expect(400)).body.message).toBe(
      'X: a conta não está certa (use números, {campos}, + - * / e parênteses)',
    )
    expect((await patch({ sheetFields: [{ label: 'X', type: 'CALCULADO', formula: '{Sorte}' }] }).expect(400)).body.message).toBe(
      'X: não achei o campo {Sorte}',
    )
    expect((await patch({ sheetFields: [{ label: 'X', type: 'ROLAGEM' }] }).expect(400)).body.message).toBe('X: escreva a fórmula')
    // Sem os Atributos da ficha base, {FOR} não existe
    expect((await patch({ baseParts: ['PERICIAS'] }).expect(400)).body.message).toBe('Soco: não achei o campo {FOR}')
    // Na ficha de NPC, nunca
    expect((await patch({ npcFields: [{ label: 'Soco', type: 'ROLAGEM', formula: '1d4 + {FOR}' }] }).expect(400)).body.message).toBe(
      'Ficha de NPC: Soco: não achei o campo {FOR}',
    )
  })

  it('a ficha não guarda valor de Calculado nem de Rolagem; na mesa, a Rolagem rola com os valores da ficha', async () => {
    const { master, system, tableId } = await setup()
    const character = await http()
      .post('/characters')
      .set('Cookie', master)
      .send({ name: 'Iris', race: 'Humana', systemId: system.id, systemSheet: { agi: 16, mod: 9, atq: 3 } })
      .expect(201)
    const detail = await http().get(`/characters/${character.body.id}`).set('Cookie', master).expect(200)
    expect(detail.body.systemSheet).toEqual({ agi: 16 })
    await prisma.characterAttributes.update({ where: { characterId: character.body.id }, data: { strength: 12 } })

    const token = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ characterId: character.body.id, x: 0, y: 0 }).expect(201))
      .body as { id: number }
    const attack = await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: token.id, sheetField: 'atq' }).expect(201)
    expect(attack.body).toMatchObject({ text: 'Ataque', characterName: 'Iris', roll: { formula: '1d20+3' } })
    expect(attack.body.roll.test).toBeUndefined()
    const punch = await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: token.id, sheetField: 'soco' }).expect(201)
    expect(punch.body.roll.formula).toBe('1d4+12')
    // O Calculado não rola
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: token.id, sheetField: 'mod' }).expect(404)
  })

  it('a Rolagem da ficha de NPC também rola', async () => {
    const { master, system, tableId } = await setup()
    const npc = (await http().post('/npcs').set('Cookie', master).send({ name: 'Sombra', systemId: system.id, systemSheet: { agi: 6 } }).expect(201)).body as {
      id: number
    }
    const token = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ npcId: npc.id, x: 0, y: 0 }).expect(201)).body as { id: number }
    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: token.id, sheetField: 'atq' }).expect(201)
    expect(res.body).toMatchObject({ text: 'Ataque', characterName: 'Sombra', roll: { formula: '1d20-2' } })
  })
})
