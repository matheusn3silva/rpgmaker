import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, ensureClass, loginAs, officialSystemId } from './helpers'

let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

const SKILLS = [
  { name: 'Lâmina rápida', type: 'ATIVA_ACAO', description: 'Dano 1d6', sparkCost: 2, upgradeDescription: 'Dano 2d6', emberCost: 1 },
  { name: 'Reflexos', type: 'PASSIVA', description: '+1 na DES', sparkCost: 5 },
]

function createClass(cookie: string[], body: Record<string, unknown>) {
  return http().post('/classes').set('Cookie', cookie).send(body)
}

/** Sistema de um usuário (sem Centelha): só as perícias e um recurso Mana. */
async function userSystem(cookie: string[]) {
  const res = await http()
    .post('/systems')
    .set('Cookie', cookie)
    .send({ name: 'Fantasia', baseParts: ['ATRIBUTOS', 'HABILIDADES'], sheetFields: [{ id: 'mana', label: 'Mana', type: 'RECURSO' }] })
    .expect(201)
  return res.body.id as number
}

describe('classes oficiais', () => {
  it('aparecem para todos, com o atributo da Centelha; ninguém edita nem exclui; dá para copiar', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const ashen = await ensureClass(prisma, 'ASHEN')
    // As classes oficiais ficam entre os testes (o clearDatabase não apaga)
    await prisma.skill.upsert({
      where: { classId_name: { classId: ashen.id, name: 'Golpe' } },
      update: { sparkCost: 1 },
      create: { name: 'Golpe', type: 'ATIVA_ACAO', description: 'Dano 1d8', sparkCost: 1, classId: ashen.id },
    })

    const list = (await http().get('/classes').set('Cookie', ana).expect(200)).body
    expect(list[0].official).toBe(true)
    expect(list.find((c: { id: number }) => c.id === ashen.id)).toMatchObject({
      id: ashen.id,
      official: true,
      isMine: false,
      archetype: 'ASHEN',
      sparkAttribute: 'constitution',
      sparkFormula: '(CON + POD) ÷ 2',
      usesSpark: true,
      skillCount: expect.any(Number),
      system: { key: 'RPGMAKER' },
    })

    await http().patch(`/classes/${ashen.id}`).set('Cookie', ana).send({ name: 'X' }).expect(403)
    await http().delete(`/classes/${ashen.id}`).set('Cookie', ana).expect(403)

    const copy = (await http().post(`/classes/${ashen.id}/copy`).set('Cookie', ana).expect(201)).body
    expect(copy).toMatchObject({ name: 'Cópia de Ashen', archetype: null, sparkAttribute: 'constitution', isMine: true, isPublic: false, canEdit: true })
    expect(copy.skills).toContainEqual(expect.objectContaining({ name: 'Golpe', sparkCost: 1 }))
  })
})

describe('classes dos usuários', () => {
  it('RPG Maker: exige o atributo da Centelha; guarda custos; privada só para o dono', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const bia = await loginAs(app, prisma, 'bia@test.com')

    const missing = await createClass(ana, { name: 'Lâmina', skills: SKILLS })
    expect(missing.status).toBe(400)
    expect(missing.body.message).toBe('Escolha o atributo da Centelha: CON, DES ou INT')
    await createClass(ana, { name: 'Lâmina', sparkAttribute: 'power' }).expect(400)

    const blade = (await createClass(ana, { name: 'Lâmina', description: 'Ágil', sparkAttribute: 'dexterity', skills: SKILLS }).expect(201)).body
    expect(blade).toMatchObject({ name: 'Lâmina', sparkAttribute: 'dexterity', usesSpark: true, isMine: true, official: false, characterCount: 0 })
    expect(blade.system.id).toBe(await officialSystemId(prisma))
    // A passiva não tem custo
    expect(blade.skills).toEqual([
      expect.objectContaining({ name: 'Lâmina rápida', sparkCost: 2, upgradeDescription: 'Dano 2d6', emberCost: 1 }),
      expect.objectContaining({ name: 'Reflexos', type: 'PASSIVA', sparkCost: 0 }),
    ])

    // Privada: a outra pessoa nem sabe que existe
    await http().get(`/classes/${blade.id}`).set('Cookie', bia).expect(404)
    expect((await http().get('/classes').set('Cookie', bia).expect(200)).body.some((c: { id: number }) => c.id === blade.id)).toBe(false)

    // Pública: todos veem e copiam, só o dono edita
    await http().patch(`/classes/${blade.id}`).set('Cookie', ana).send({ isPublic: true }).expect(200)
    const seen = (await http().get(`/classes/${blade.id}`).set('Cookie', bia).expect(200)).body
    expect(seen).toMatchObject({ isMine: false, canEdit: false, characterCount: null, ownerName: expect.any(String) })
    expect((await http().patch(`/classes/${blade.id}`).set('Cookie', bia).send({ name: 'Minha' }).expect(403)).body.message).toBe(
      'Só quem criou a classe pode alterá-la',
    )
    await http().post(`/classes/${blade.id}/copy`).set('Cookie', bia).expect(201)
  })

  it('edição: a lista de habilidades enviada substitui a anterior; o resto fica', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const blade = (await createClass(ana, { name: 'Lâmina', sparkAttribute: 'dexterity', skills: SKILLS }).expect(201)).body
    const renamed = (await http().patch(`/classes/${blade.id}`).set('Cookie', ana).send({ name: 'Lâmina Sombria' }).expect(200)).body
    expect(renamed.skills).toHaveLength(2)
    const edited = (await http()
      .patch(`/classes/${blade.id}`)
      .set('Cookie', ana)
      .send({ sparkAttribute: 'intelligence', skills: [{ name: 'Sombra', description: 'Some' }] })
      .expect(200)).body
    expect(edited).toMatchObject({ name: 'Lâmina Sombria', sparkAttribute: 'intelligence' })
    expect(edited.skills).toEqual([expect.objectContaining({ name: 'Sombra', type: 'ATIVA_ACAO' })])

    const dup = await http().patch(`/classes/${blade.id}`).set('Cookie', ana).send({ skills: [SKILLS[0], { ...SKILLS[0], name: 'LÂMINA RÁPIDA' }] })
    expect(dup.status).toBe(400)
  })

  it('outro sistema: sem Centelha (custos, aprimoramento e atributo ignorados); filtro por sistema', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const systemId = await userSystem(ana)
    const knight = (await createClass(ana, { name: 'Cavaleiro', systemId, sparkAttribute: 'dexterity', skills: SKILLS }).expect(201)).body
    expect(knight).toMatchObject({ sparkAttribute: null, sparkFormula: null, usesSpark: false, system: { id: systemId, name: 'Fantasia' } })
    expect(knight.skills[0]).toMatchObject({ sparkCost: 0, upgradeDescription: null, emberCost: 0 })

    await ensureClass(prisma, 'ASHEN')
    const onlyThere = (await http().get(`/classes?systemId=${systemId}`).set('Cookie', ana).expect(200)).body
    expect(onlyThere.map((c: { name: string }) => c.name)).toEqual(['Cavaleiro'])

    // Sistema privado de outra pessoa: não dá para criar classe nele
    const bia = await loginAs(app, prisma, 'bia@test.com')
    await createClass(bia, { name: 'Intrusa', systemId }).expect(400)
  })
})

describe('classe na ficha', () => {
  it('RPG Maker: a Centelha usa o atributo da classe; classe privada de outra pessoa não vale', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const bia = await loginAs(app, prisma, 'bia@test.com')
    const blade = (await createClass(ana, { name: 'Lâmina', sparkAttribute: 'dexterity' }).expect(201)).body

    const sheet = (await http()
      .post('/characters')
      .set('Cookie', ana)
      .send({ name: 'Iris', race: 'Humana', classId: blade.id, dexterity: 16, power: 12 })
      .expect(201)).body
    const detail = (await http().get(`/characters/${sheet.id}`).set('Cookie', ana).expect(200)).body
    // Centelha = (DES 16 + POD 12) / 2 = 14; Brasa = 12 / 2 = 6
    expect(detail).toMatchObject({ class_name: 'Lâmina', archetype: null, sparkAttribute: 'dexterity', sparkFormula: '(DES + POD) ÷ 2' })
    expect(detail.status).toMatchObject({ spark: 14, embers: 6 })

    const denied = await http().post('/characters').set('Cookie', bia).send({ name: 'Ladra', race: 'Humana', classId: blade.id })
    expect(denied.status).toBe(400)
    expect(denied.body.message).toBe('Escolha uma classe que você possa usar')

    // Em uso: não exclui
    expect((await http().delete(`/classes/${blade.id}`).set('Cookie', ana).expect(409)).body.message).toContain('1 ficha')
  })

  it('o jogador usa a classe privada do Mestre da mesa e continua com ela se a mesa acabar', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const player = await loginAs(app, prisma, 'jogador@test.com')
    const own = (await createClass(master, { name: 'Guardião', sparkAttribute: 'constitution' }).expect(201)).body
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body
    await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)

    expect((await http().get('/classes').set('Cookie', player).expect(200)).body.some((c: { id: number }) => c.id === own.id)).toBe(true)
    const sheet = (await http().post('/characters').set('Cookie', player).send({ name: 'Rook', race: 'Humano', classId: own.id }).expect(201)).body

    await http().delete(`/tables/${table.id}`).set('Cookie', master).expect(204)
    // Manter a classe na edição sempre vale; e o jogador ainda vê a classe da ficha dele
    await http().put(`/characters/${sheet.id}`).set('Cookie', player).send({ name: 'Rook', race: 'Humano', classId: own.id }).expect(200)
    await http().get(`/classes/${own.id}`).set('Cookie', player).expect(200)
    // Mas não escolhe mais para uma ficha nova
    await http().post('/characters').set('Cookie', player).send({ name: 'Outro', race: 'Humano', classId: own.id }).expect(400)
  })

  it('outro sistema: a classe é opcional, sem Centelha; na mesa, as habilidades dela não custam nada', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const systemId = await userSystem(master)
    const knight = (await createClass(master, { name: 'Cavaleiro', systemId, skills: [{ name: 'Investida', description: 'Dano 1d8' }] }).expect(201)).body

    await http().post('/characters').set('Cookie', master).send({ name: 'Sem classe', race: 'Humano', systemId }).expect(201)
    const sheet = (await http()
      .post('/characters')
      .set('Cookie', master)
      .send({ name: 'Rhys', race: 'Humano', systemId, classId: knight.id, power: 14 })
      .expect(201)).body
    const detail = (await http().get(`/characters/${sheet.id}`).set('Cookie', master).expect(200)).body
    expect(detail).toMatchObject({ classId: knight.id, class_name: 'Cavaleiro', archetype: null, sparkAttribute: null })
    expect(detail.status).toMatchObject({ spark: 0, embers: 0 })

    // Uma classe do RPG Maker numa ficha deste sistema é descartada
    const ashen = await ensureClass(prisma, 'ASHEN')
    const other = (await http().post('/characters').set('Cookie', master).send({ name: 'Iris', race: 'Humana', systemId, classId: ashen.id }).expect(201)).body
    expect((await http().get(`/characters/${other.id}`).set('Cookie', master).expect(200)).body.classId).toBeNull()

    // Na mesa
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId }).expect(201)).body
    const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ characterId: sheet.id, x: 0, y: 0 }).expect(201)).body
    expect(token.character.class).toEqual({ name: 'Cavaleiro', archetype: null })
    expect(token.maxSpark).toBeNull()

    const tableSheet = (await http().get(`/tables/${table.id}/tokens/${token.id}/sheet`).set('Cookie', master).expect(200)).body
    expect(tableSheet).toMatchObject({ className: 'Cavaleiro', archetype: null })
    const skill = tableSheet.skills.find((s: { origin: string }) => s.origin === 'class')
    expect(skill).toMatchObject({ name: 'Investida', sparkCost: 0 })

    const used = (await http().post(`/tables/${table.id}/rolls`).set('Cookie', master).send({ tokenId: token.id, skillId: skill.id, skillOrigin: 'class' }).expect(201)).body
    expect(used).toMatchObject({ text: 'Usou Investida', roll: { formula: '1d8', skill: { name: 'Investida', sparkCost: 0 } } })
    const upgrade = await http().post(`/tables/${table.id}/rolls`).set('Cookie', master).send({ tokenId: token.id, skillId: skill.id, skillOrigin: 'class', upgrade: true })
    expect(upgrade.status).toBe(400)
    expect(upgrade.body.message).toBe('Este sistema não tem aprimoramento com Brasa')
  })
})
