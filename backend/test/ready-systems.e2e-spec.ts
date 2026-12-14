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

async function systemId(key: string) {
  return (await prisma.rpgSystem.findUniqueOrThrow({ where: { key }, select: { id: true } })).id
}

/** Mesa do sistema (pela `key` dos prontos ou pelo id), ficha com os valores dados e a peça dela na mesa. */
async function tableWithToken(cookie: string[], system: string | number, systemSheet: Record<string, unknown>) {
  const id = typeof system === 'number' ? system : await systemId(system)
  const table = (await http().post('/tables').set('Cookie', cookie).send({ name: 'Mesa', systemId: id }).expect(201)).body
  const character = (await http()
    .post('/characters')
    .set('Cookie', cookie)
    .send({ name: 'Herói', race: 'Humano', systemId: id, systemSheet })
    .expect(201)).body
  const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', cookie).send({ characterId: character.id, x: 0, y: 0 }).expect(201)).body
  return { tableId: table.id as number, token }
}

const roll = (cookie: string[], tableId: number, body: Record<string, unknown>) =>
  http().post(`/tables/${tableId}/rolls`).set('Cookie', cookie).send(body).expect(201)

describe('sistemas prontos', () => {
  it('vêm com o app: campos próprios, sem a ficha do RPG Maker, Vida nos Pontos de Vida', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    for (const [key, rule] of [
      ['DND5E', 'D20_MODIFICADOR'],
      ['CTHULHU7', 'D100_ABAIXO'],
    ] as const) {
      const detail = (await http().get(`/systems/${await systemId(key)}`).set('Cookie', ana).expect(200)).body
      expect(detail).toMatchObject({ key, testRule: rule, official: false, builtIn: true, canEdit: false, canUse: true, baseParts: [], lifeField: 'pv' })
      expect(detail.sheetFields.length).toBeGreaterThan(20)
      expect(detail.rules).toContain('Créditos')
    }
    // Cada um traz os links das regras oficiais, antes dos créditos
    const links: Record<string, string> = {
      DND5E: 'https://www.dndbeyond.com/srd',
      CTHULHU7: 'https://www.chaosium.com/cthulhu-quickstart/',
    }
    for (const [key, url] of Object.entries(links)) {
      const { rules } = (await http().get(`/systems/${await systemId(key)}`).set('Cookie', ana)).body as { rules: string }
      expect(rules).toContain(`](${url})`)
      expect(rules.indexOf('## Regras oficiais')).toBeLessThan(rules.indexOf('## Créditos'))
    }

    // D&D: perícias ligadas aos atributos
    const dnd = (await http().get(`/systems/${await systemId('DND5E')}`).set('Cookie', ana)).body
    expect(dnd.sheetFields).toContainEqual({ id: 'furtividade', label: 'Furtividade', type: 'PERICIA', attribute: 'des' })
    // A iniciativa testa a Destreza deles
    expect(dnd.initiativeField).toBe('des')
    expect((await http().get(`/systems/${await systemId('CTHULHU7')}`).set('Cookie', ana)).body.initiativeField).toBe('des')
  })

  it('só os que têm regras oficiais grátis: Ordem Paranormal saiu', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const keys = ((await http().get('/systems').set('Cookie', ana).expect(200)).body as { key: string | null }[]).map((s) => s.key).filter(Boolean)
    expect(keys.sort()).toEqual(['CTHULHU7', 'DND5E', 'RPGMAKER'])
  })

  it('ninguém edita nem exclui; a cópia leva campos, ligações e partes', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const id = await systemId('DND5E')
    const edit = await http().patch(`/systems/${id}`).set('Cookie', ana).send({ name: 'Minha' }).expect(403)
    expect(edit.body.message).toBe('Os sistemas prontos não podem ser editados. Faça uma cópia para adaptar.')
    await http().delete(`/systems/${id}`).set('Cookie', ana).expect(403)

    const copy = (await http().post(`/systems/${id}/copy`).set('Cookie', ana).expect(201)).body
    expect(copy).toMatchObject({ key: null, builtIn: false, isMine: true, canEdit: true, testRule: 'D20_MODIFICADOR', baseParts: [], lifeField: 'pv' })
    expect(copy.sheetFields).toContainEqual({ id: 'furtividade', label: 'Furtividade', type: 'PERICIA', attribute: 'des' })
  })

  it('D&D: atributo soma o modificador; perícia soma o bônus e o modificador do atributo dela', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const { tableId, token } = await tableWithToken(ana, 'DND5E', { des: 15, for: 8, furtividade: 2, pv: { current: 9, max: 9 } })
    expect(token).toMatchObject({ hp: 9, maxHp: 9, spark: null })

    const des = (await roll(ana, tableId, { tokenId: token.id, sheetField: 'des' })).body
    expect(des.roll.formula).toBe('1d20+2')
    const strength = (await roll(ana, tableId, { tokenId: token.id, sheetField: 'for' })).body
    expect(strength.roll.formula).toBe('1d20-1')
    const stealth = (await roll(ana, tableId, { tokenId: token.id, sheetField: 'furtividade', mode: 'VANTAGEM' })).body
    expect(stealth.roll.formula).toBe('2d20kh1+4')
    expect(stealth.roll.test).toMatchObject({ kind: 'PERICIA', value: 2, attribute: 15, rule: 'D20_MODIFICADOR' })
  })

  it('regra "um d20 por ponto do atributo" (sistema do usuário): a perícia rola os dados do atributo e soma o treino', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const own = (await http()
      .post('/systems')
      .set('Cookie', ana)
      .send({
        name: 'Paranormal da casa',
        testRule: 'D20_DADOS_ATRIBUTO',
        baseParts: [],
        sheetFields: [
          { id: 'agi', label: 'Agilidade', type: 'ATRIBUTO' },
          { id: 'for', label: 'Força', type: 'ATRIBUTO' },
          { id: 'pontaria', label: 'Pontaria', type: 'PERICIA', attribute: 'agi' },
          { id: 'pv', label: 'Pontos de Vida', type: 'RECURSO' },
        ],
        lifeField: 'pv',
      })
      .expect(201)).body as { id: number }
    const { tableId, token } = await tableWithToken(ana, own.id, { agi: 3, for: 0, pontaria: 5, pv: { current: 20, max: 20 } })
    expect((await roll(ana, tableId, { tokenId: token.id, sheetField: 'agi' })).body.roll.formula).toBe('3d20kh1')
    expect((await roll(ana, tableId, { tokenId: token.id, sheetField: 'for' })).body.roll.formula).toBe('2d20kl1')
    const aim = (await roll(ana, tableId, { tokenId: token.id, sheetField: 'pontaria', mode: 'DESVANTAGEM' })).body
    expect(aim.roll.formula).toBe('2d20kh1+5')
    expect(aim.roll.test.outcome).toBeNull()
  })

  it('Chamado de Cthulhu: 1d100 abaixo do valor, com níveis', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const { tableId, token } = await tableWithToken(ana, 'CTHULHU7', { p20: 50, pv: { current: 11, max: 11 } })
    const dodge = (await roll(ana, tableId, { tokenId: token.id, sheetField: 'p20' })).body
    expect(dodge.text).toBe('Esquivar')
    expect(dodge.roll.formula).toBe('1d100')
    expect(dodge.roll.test.thresholds).toEqual({ normal: 50, good: 25, extreme: 10 })
  })
})
