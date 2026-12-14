import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, ensureClass, loginAs } from './helpers'

/**
 * Habilidades fora do RPG Maker (decisão do autor em 2026-12-12): em vez de Centelha e Brasa,
 * cada habilidade escolhe o Recurso da ficha do sistema que gasta (Mana, Energia…).
 */
let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

/** Sistema sem Atributos: Mana (gasta pelas habilidades) e PV (a Vida da peça, que as habilidades não gastam). */
async function arcaneSystem(cookie: string[]) {
  const res = await http()
    .post('/systems')
    .set('Cookie', cookie)
    .send({
      name: 'Arcano',
      baseParts: ['HABILIDADES'],
      sheetFields: [
        { id: 'mana', label: 'Mana', type: 'RECURSO' },
        { id: 'pv', label: 'PV', type: 'RECURSO' },
      ],
      lifeField: 'pv',
    })
    .expect(201)
  return res.body.id as number
}

const FIREBALL = { name: 'Bola de fogo', type: 'ATIVA_ACAO', description: 'Dano 2d6', resourceField: 'mana', resourceCost: 3 }

describe('Recurso das habilidades de classe', () => {
  it('a classe mostra os Recursos do sistema; a habilidade guarda o seu; Recurso que não existe = 400', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const systemId = await arcaneSystem(master)

    const mage = (await http().post('/classes').set('Cookie', master).send({ name: 'Mago', systemId, skills: [FIREBALL] }).expect(201)).body
    // A Vida da peça (PV) não entra: dano e cura cuidam dela
    expect(mage.resources).toEqual([{ id: 'mana', label: 'Mana' }])
    expect(mage.skills[0]).toMatchObject({ name: 'Bola de fogo', sparkCost: 0, resourceField: 'mana', resourceCost: 3 })

    for (const resourceField of ['energia', 'pv']) {
      const res = await http()
        .post('/classes')
        .set('Cookie', master)
        .send({ name: `Outra ${resourceField}`, systemId, skills: [{ ...FIREBALL, resourceField }] })
        .expect(400)
      expect(res.body.message).toBe('Bola de fogo: Escolha um Recurso da ficha do sistema')
    }

    // A cópia leva o Recurso
    const copy = (await http().post(`/classes/${mage.id}/copy`).set('Cookie', master).expect(201)).body
    expect(copy.skills[0]).toMatchObject({ resourceField: 'mana', resourceCost: 3 })
  })

  it('no RPG Maker as habilidades usam Centelha: o Recurso é ignorado', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const own = (
      await http()
        .post('/classes')
        .set('Cookie', ana)
        .send({ name: 'Caçador', sparkAttribute: 'dexterity', skills: [{ ...FIREBALL, sparkCost: 2 }] })
        .expect(201)
    ).body
    expect(own.resources).toEqual([])
    expect(own.skills[0]).toMatchObject({ sparkCost: 2, resourceField: null, resourceCost: 0 })
  })

  it('na mesa, usar gasta o Recurso da ficha; sem o bastante, 400', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const systemId = await arcaneSystem(master)
    const mage = (await http().post('/classes').set('Cookie', master).send({ name: 'Mago', systemId, skills: [FIREBALL] }).expect(201)).body
    const sheet = (
      await http()
        .post('/characters')
        .set('Cookie', master)
        .send({ name: 'Lis', race: 'Humana', systemId, classId: mage.id, systemSheet: { mana: { current: 5, max: 10 }, pv: { current: 8, max: 8 } } })
        .expect(201)
    ).body
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId }).expect(201)).body
    const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ characterId: sheet.id, x: 0, y: 0 }).expect(201)).body

    const tableSheet = (await http().get(`/tables/${table.id}/tokens/${token.id}/sheet`).set('Cookie', master).expect(200)).body
    const skill = tableSheet.skills.find((s: { name: string }) => s.name === 'Bola de fogo')
    expect(skill).toMatchObject({ origin: 'class', resourceField: 'mana', resourceCost: 3 })

    const used = (await http().post(`/tables/${table.id}/rolls`).set('Cookie', master).send({ tokenId: token.id, skillId: skill.id, skillOrigin: 'class' }).expect(201)).body
    expect(used).toMatchObject({ text: 'Usou Bola de fogo', roll: { formula: '2d6', skill: { name: 'Bola de fogo', sparkCost: 0, resource: { label: 'Mana', cost: 3 } } } })
    const after = await prisma.character.findUniqueOrThrow({ where: { id: sheet.id }, select: { systemSheet: true } })
    expect(after.systemSheet).toEqual({ mana: { current: 2, max: 10 }, pv: { current: 8, max: 8 } })

    const short = await http().post(`/tables/${table.id}/rolls`).set('Cookie', master).send({ tokenId: token.id, skillId: skill.id, skillOrigin: 'class' })
    expect(short.status).toBe(400)
    expect(short.body.message).toBe('Mana insuficiente: a habilidade gasta 3 e a ficha tem 2')
  })
})

describe('Recurso das habilidades do personagem', () => {
  it('a habilidade própria escolhe um Recurso da ficha; a passiva não gasta; no RPG Maker é ignorado', async () => {
    const player = await loginAs(app, prisma, 'jogador@test.com')
    const systemId = await arcaneSystem(player)
    const sheet = (await http().post('/characters').set('Cookie', player).send({ name: 'Rook', race: 'Humano', systemId }).expect(201)).body

    const created = (await http().post(`/characters/${sheet.id}/skills`).set('Cookie', player).send({ ...FIREBALL, resourceCost: 2 }).expect(201)).body
    expect(created).toMatchObject({ resourceField: 'mana', resourceCost: 2 })

    const wrong = await http().post(`/characters/${sheet.id}/skills`).set('Cookie', player).send({ ...FIREBALL, name: 'Outra', resourceField: 'pv' })
    expect(wrong.status).toBe(400)
    expect(wrong.body.message).toBe('Escolha um Recurso da ficha do sistema')
    const tooMuch = await http().post(`/characters/${sheet.id}/skills`).set('Cookie', player).send({ ...FIREBALL, name: 'Cara', resourceCost: 100 })
    expect(tooMuch.status).toBe(400)

    // Mudar só o nome mantém o Recurso; virar passiva tira o custo
    const renamed = (await http().put(`/characters/${sheet.id}/skills/${created.id}`).set('Cookie', player).send({ name: 'Bola de fogo maior' }).expect(200)).body
    expect(renamed).toMatchObject({ name: 'Bola de fogo maior', resourceField: 'mana', resourceCost: 2 })
    const passive = (await http().put(`/characters/${sheet.id}/skills/${created.id}`).set('Cookie', player).send({ type: 'PASSIVA' }).expect(200)).body
    expect(passive).toMatchObject({ type: 'PASSIVA', resourceField: null, resourceCost: 0 })

    // No RPG Maker, a habilidade usa Centelha
    const ashen = await ensureClass(prisma, 'ASHEN')
    const rpgmaker = (await http().post('/characters').set('Cookie', player).send({ name: 'Iris', race: 'Humana', classId: ashen.id }).expect(201)).body
    const official = (await http().post(`/characters/${rpgmaker.id}/skills`).set('Cookie', player).send({ ...FIREBALL, sparkCost: 1 }).expect(201)).body
    expect(official).toMatchObject({ sparkCost: 1, resourceField: null, resourceCost: 0 })
  })

  it('na mesa, a habilidade própria também gasta o Recurso', async () => {
    const player = await loginAs(app, prisma, 'jogador@test.com')
    const systemId = await arcaneSystem(player)
    const sheet = (
      await http()
        .post('/characters')
        .set('Cookie', player)
        .send({ name: 'Rook', race: 'Humano', systemId, systemSheet: { mana: { current: 4, max: 4 } } })
        .expect(201)
    ).body
    const own = (await http().post(`/characters/${sheet.id}/skills`).set('Cookie', player).send({ ...FIREBALL, resourceCost: 4 }).expect(201)).body
    const table = (await http().post('/tables').set('Cookie', player).send({ name: 'Mesa', systemId }).expect(201)).body
    const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ characterId: sheet.id, x: 0, y: 0 }).expect(201)).body

    await http().post(`/tables/${table.id}/rolls`).set('Cookie', player).send({ tokenId: token.id, skillId: own.id, skillOrigin: 'character' }).expect(201)
    const after = await prisma.character.findUniqueOrThrow({ where: { id: sheet.id }, select: { systemSheet: true } })
    expect(after.systemSheet).toMatchObject({ mana: { current: 0, max: 4 } })
  })
})
