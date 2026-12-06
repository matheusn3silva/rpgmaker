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

interface System {
  id: number
  key: string | null
  name: string
  official: boolean
  isMine: boolean
  isPublic: boolean
}

async function createSystem(cookie: string[], body: Record<string, unknown>) {
  const res = await http().post('/systems').set('Cookie', cookie).send(body)
  expect(res.status).toBe(201)
  return res.body as System & { quickRolls: { name: string; formula: string }[] }
}

const official = async (cookie: string[]) => ((await http().get('/systems').set('Cookie', cookie).expect(200)).body as System[])[0]

describe('GET /systems', () => {
  it('o oficial primeiro, os prontos, depois os seus, depois os públicos; privados alheios não aparecem', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const bia = await loginAs(app, prisma, 'bia@test.com')
    await createSystem(bia, { name: 'Aberto da Bia', isPublic: true })
    await createSystem(bia, { name: 'Segredo da Bia' })
    await createSystem(ana, { name: 'Zumbis' })

    const res = await http().get('/systems').set('Cookie', ana).expect(200)
    const list = res.body as (System & { ownerName: string | null; tableCount: number | null })[]
    expect(list.map((s) => s.name)).toEqual([
      'RPG Maker',
      'Chamado de Cthulhu (7ª edição)',
      'D&D 5ª edição (SRD 5.1)',
      'Ordem Paranormal',
      'Zumbis',
      'Aberto da Bia',
    ])
    expect(list[0]).toMatchObject({ key: 'RPGMAKER', official: true, builtIn: true, isMine: false, ownerName: null })
    expect(list[1]).toMatchObject({ key: 'CTHULHU7', official: false, builtIn: true, ownerName: null })
    expect(list[4]).toMatchObject({ isMine: true, builtIn: false, tableCount: 0 })
    expect(list[5]).toMatchObject({ isMine: false, ownerName: 'Test User', tableCount: null })
  })

  it('exige login', async () => {
    await http().get('/systems').expect(401)
  })
})

describe('POST /systems', () => {
  it('cria privado por padrão, com as rolagens rápidas normalizadas', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const system = await createSystem(ana, {
      name: '  Horror  ',
      description: 'Terror cósmico',
      rules: '# Regras\nSanidade começa em 50.',
      testRule: 'D100_ABAIXO',
      quickRolls: [{ name: 'Sanidade', formula: '1D100' }],
    })
    expect(system).toMatchObject({
      name: 'Horror',
      isPublic: false,
      isMine: true,
      official: false,
      testRule: 'D100_ABAIXO',
      rules: '# Regras\nSanidade começa em 50.',
      quickRolls: [{ name: 'Sanidade', formula: '1d100' }],
      canEdit: true,
      canUse: true,
    })
  })

  it('valida nome, regra de teste e fórmulas', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    let res = await http().post('/systems').set('Cookie', ana).send({ name: ' ' })
    expect(res.status).toBe(400)
    res = await http().post('/systems').set('Cookie', ana).send({ name: 'X', testRule: 'SORTE' })
    expect(res.body.message).toBe('Escolha uma regra de teste da lista')
    res = await http().post('/systems').set('Cookie', ana).send({ name: 'X', quickRolls: [{ name: 'Queda', formula: 'abc' }] })
    expect(res.status).toBe(400)
    expect(res.body.message).toMatch(/^Queda:/)
  })

  it('limite de sistemas por pessoa', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'ana@test.com' } })
    await prisma.rpgSystem.createMany({ data: Array.from({ length: 20 }, (_, i) => ({ name: `S${i}`, ownerId: user.id })) })
    const res = await http().post('/systems').set('Cookie', ana).send({ name: 'Mais um' })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Você pode ter até 20 sistemas')
  })
})

describe('ver, editar e excluir', () => {
  it('privado de outra pessoa → 404; público → vê mas não edita; oficial → ninguém edita', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const bia = await loginAs(app, prisma, 'bia@test.com')
    const secret = await createSystem(bia, { name: 'Segredo' })
    const open = await createSystem(bia, { name: 'Aberto', isPublic: true })
    const rpgmaker = await official(ana)

    await http().get(`/systems/${secret.id}`).set('Cookie', ana).expect(404)
    await http().patch(`/systems/${secret.id}`).set('Cookie', ana).send({ name: 'Meu' }).expect(404)

    const seen = await http().get(`/systems/${open.id}`).set('Cookie', ana).expect(200)
    expect(seen.body).toMatchObject({ canEdit: false, canUse: true })
    await http().patch(`/systems/${open.id}`).set('Cookie', ana).send({ name: 'Meu' }).expect(403)
    await http().delete(`/systems/${open.id}`).set('Cookie', ana).expect(403)

    const res = await http().patch(`/systems/${rpgmaker.id}`).set('Cookie', ana).send({ name: 'Meu' })
    expect(res.status).toBe(403)
    expect(res.body.message).toMatch(/oficial não pode ser editado/)
  })

  it('o dono edita (só os campos enviados) e exclui', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const system = await createSystem(ana, { name: 'Velho', description: 'Desc', quickRolls: [{ name: 'A', formula: '1d6' }] })
    const res = await http().patch(`/systems/${system.id}`).set('Cookie', ana).send({ name: 'Novo', testRule: 'DADOS_2D6', isPublic: true }).expect(200)
    expect(res.body).toMatchObject({ name: 'Novo', description: 'Desc', testRule: 'DADOS_2D6', isPublic: true, quickRolls: [{ name: 'A', formula: '1d6' }] })

    await http().delete(`/systems/${system.id}`).set('Cookie', ana).expect(204)
    await http().get(`/systems/${system.id}`).set('Cookie', ana).expect(404)
  })

  it('não exclui sistema em uso numa mesa (409); depois de trocar, exclui', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const system = await createSystem(ana, { name: 'Em uso' })
    const table = (await http().post('/tables').set('Cookie', ana).send({ name: 'Mesa', systemId: system.id }).expect(201)).body

    const res = await http().delete(`/systems/${system.id}`).set('Cookie', ana)
    expect(res.status).toBe(409)
    expect(res.body.message).toBe('Este sistema está em uso em 1 mesa. Troque o sistema dela antes de excluir.')

    const rpgmaker = await official(ana)
    await http().patch(`/tables/${table.id}`).set('Cookie', ana).send({ systemId: rpgmaker.id }).expect(200)
    await http().delete(`/systems/${system.id}`).set('Cookie', ana).expect(204)
  })

  it('quem joga numa mesa vê o sistema privado do Mestre (mas não pode usá-lo em outra mesa)', async () => {
    const master = await loginAs(app, prisma, 'mestre@test.com')
    const player = await loginAs(app, prisma, 'jogador@test.com')
    const system = await createSystem(master, { name: 'Da casa', rules: 'Regra da casa' })
    const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa', systemId: system.id }).expect(201)).body

    await http().get(`/systems/${system.id}`).set('Cookie', player).expect(404)
    await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
    const res = await http().get(`/systems/${system.id}`).set('Cookie', player).expect(200)
    expect(res.body).toMatchObject({ rules: 'Regra da casa', canEdit: false, canUse: false })
    await http().post('/tables').set('Cookie', player).send({ name: 'Minha', systemId: system.id }).expect(400)
  })
})

describe('POST /systems/:id/copy', () => {
  it('copia o oficial (ou um visível) como sistema privado seu', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const rpgmaker = await official(ana)
    const res = await http().post(`/systems/${rpgmaker.id}/copy`).set('Cookie', ana).expect(201)
    expect(res.body).toMatchObject({ name: 'Cópia de RPG Maker', key: null, official: false, isMine: true, isPublic: false, testRule: 'D20_TABELA', canEdit: true })
  })

  it('não copia o que não pode ver', async () => {
    const ana = await loginAs(app, prisma, 'ana@test.com')
    const bia = await loginAs(app, prisma, 'bia@test.com')
    const secret = await createSystem(bia, { name: 'Segredo' })
    await http().post(`/systems/${secret.id}/copy`).set('Cookie', ana).expect(404)
  })
})
