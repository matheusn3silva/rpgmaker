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

const STUN = { name: 'Atordoado', kind: 'DEBUFF', icon: 'stun', turns: 1, skipTurn: true }

/** Mestre + jogador; o jogador tem a Iris (Ashen, Centelha 10); o Mestre, um Lobo (Vida 12) e um Corvo (Vida 6). */
async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body as { id: number; inviteCode: string }
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)
  const rpgClass = await ensureClass(prisma)
  const character = (await http().post('/characters').set('Cookie', player).send({ name: 'Iris', race: 'Humana', classId: rpgClass.id }).expect(201)).body as {
    id: number
  }
  const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ characterId: character.id, x: 0, y: 0 }).expect(201))
    .body as { id: number; maxHp: number }
  const wolf = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ name: 'Lobo', maxHp: 12, x: 3, y: 0 }).expect(201)).body
  const crow = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ name: 'Corvo', maxHp: 6, x: 4, y: 0 }).expect(201)).body
  return { master, player, tableId: table.id, characterId: character.id, token, wolfId: wolf.id as number, crowId: crow.id as number }
}

const row = (id: number) => prisma.tableToken.findUniqueOrThrow({ where: { id } })

describe('habilidade com alvos', () => {
  it('o dano rolado sai de cada alvo (o escudo primeiro) e o efeito entra em todos', async () => {
    const { master, player, tableId, characterId, token, wolfId, crowId } = await setup()
    const skill = (
      await http()
        .post(`/characters/${characterId}/skills`)
        .set('Cookie', player)
        .send({ name: 'Onda de choque', description: 'Dano 1d4+10', sparkCost: 2, targeting: { roll: 'DANO', effect: STUN } })
        .expect(201)
    ).body
    expect(skill.targeting).toEqual({
      roll: 'DANO',
      effect: { name: 'Atordoado', kind: 'DEBUFF', icon: 'stun', maxHp: 0, maxSpark: 0, test: null, perTurn: 0, turns: 1, skipTurn: true },
      upgradeEffect: null,
      damageType: 'SOBRENATURAL',
    })
    await http().patch(`/tables/${tableId}/tokens/${wolfId}`).set('Cookie', master).send({ shield: 3 }).expect(200)

    // A Ficha da mesa mostra os alvos da habilidade (a tela entra no modo de mirar)
    const sheet = (await http().get(`/tables/${tableId}/tokens/${token.id}/sheet`).set('Cookie', player).expect(200)).body
    expect(sheet.skills.find((s: { name: string }) => s.name === 'Onda de choque')).toMatchObject({ targeting: { roll: 'DANO', effect: { skipTurn: true } } })

    const res = await http()
      .post(`/tables/${tableId}/rolls`)
      .set('Cookie', player)
      .send({ tokenId: token.id, skillId: skill.id, skillOrigin: 'character', targetTokenIds: [wolfId, crowId] })
      .expect(201)
    const total = res.body.roll.total as number
    expect(total).toBeGreaterThanOrEqual(11)
    expect(res.body.text).toBe('Usou Onda de choque. Alvos: Lobo e Corvo.')
    expect(res.body.roll.skill).toMatchObject({
      name: 'Onda de choque',
      targetRoll: 'DANO',
      targets: [{ name: 'Lobo' }, { name: 'Corvo' }],
      effect: { name: 'Atordoado', kind: 'DEBUFF', icon: 'stun' },
    })

    const wolf = await row(wolfId)
    expect(wolf).toMatchObject({ hp: 12 - (total - 3), shield: 0 })
    expect(wolf.effects).toEqual([expect.objectContaining({ name: 'Atordoado', turns: 1, skipTurn: true })])
    expect(await row(crowId)).toMatchObject({ hp: 0, effects: [expect.objectContaining({ name: 'Atordoado' })] })
    expect((await row(token.id)).spark).toBe(8)
  })

  it('cura: o efeito entra antes e a cura chega ao novo máximo; vale na própria peça', async () => {
    const { player, tableId, characterId, token } = await setup()
    const skill = (
      await http()
        .post(`/characters/${characterId}/skills`)
        .set('Cookie', player)
        .send({ name: 'Bênção', description: 'Cura 1d4', targeting: { roll: 'CURA', effect: { name: 'Abençoado', kind: 'BUFF', icon: 'blessed', maxHp: 2 } } })
        .expect(201)
    ).body
    await http().post(`/tables/${tableId}/tokens/${token.id}/hit`).set('Cookie', player).send({ kind: 'DANO', amount: 5 }).expect(201)

    const res = await http()
      .post(`/tables/${tableId}/rolls`)
      .set('Cookie', player)
      .send({ tokenId: token.id, skillId: skill.id, skillOrigin: 'character', targetTokenIds: [token.id] })
      .expect(201)
    const total = res.body.roll.total as number
    // Vida máx. +2 leva a atual junto (M − 5 + 2) e a cura soma o dado
    expect((await row(token.id)).hp).toBe(token.maxHp - 3 + total)
    expect(res.body.roll.skill).toMatchObject({ targetRoll: 'CURA', targets: [{ name: 'Iris' }] })
  })

  it('peça morta fica de fora; peça com o máximo de efeitos só não ganha o efeito', async () => {
    const { player, tableId, characterId, token, wolfId, crowId } = await setup()
    await prisma.tableToken.update({ where: { id: wolfId }, data: { hp: 0, dead: true } })
    const full = Array.from({ length: 12 }, (_, i) => ({ id: `e${i}`, name: `E${i}`, kind: 'BUFF' }))
    await prisma.tableToken.update({ where: { id: crowId }, data: { effects: full } })
    const skill = (
      await http()
        .post(`/characters/${characterId}/skills`)
        .set('Cookie', player)
        .send({ name: 'Grito', description: 'Assusta', targeting: { roll: 'NENHUM', effect: { name: 'Amedrontado', kind: 'DEBUFF', icon: 'fear' } } })
        .expect(201)
    ).body

    const res = await http()
      .post(`/tables/${tableId}/rolls`)
      .set('Cookie', player)
      .send({ tokenId: token.id, skillId: skill.id, skillOrigin: 'character', targetTokenIds: [wolfId, crowId] })
      .expect(201)
    expect(res.body.text).toBe('Usou Grito. Alvos: Corvo. Sem espaço para mais efeitos: Corvo. Fora de combate: Lobo.')
    expect(await row(wolfId)).toMatchObject({ hp: 0, effects: [] })
    expect(((await row(crowId)).effects as unknown[]).length).toBe(12)
  })

  it('valida os alvos antes de gastar a Centelha', async () => {
    const { master, player, tableId, characterId, token, wolfId } = await setup()
    const url = `/characters/${characterId}/skills`
    const plain = (await http().post(url).set('Cookie', player).send({ name: 'Golpe', description: 'Dano 1d6', sparkCost: 2 }).expect(201)).body
    expect(plain.targeting).toBeNull()
    const targeted = (await http().post(url).set('Cookie', player).send({ name: 'Raio', description: 'Dano 1d6', sparkCost: 2, targeting: { roll: 'DANO' } }).expect(201)).body
    const use = (skillId: number, targetTokenIds: unknown) =>
      http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId: token.id, skillId, skillOrigin: 'character', targetTokenIds })

    expect((await use(plain.id, [wolfId]).expect(400)).body.message).toBe('Esta habilidade não tem alvos')
    expect((await use(targeted.id, [wolfId, wolfId]).expect(400)).body.message).toBe('Cada peça entra uma vez só')
    await use(targeted.id, [999999]).expect(404)
    await use(targeted.id, 'Lobo').expect(400)
    const scene = (await http().post(`/tables/${tableId}/scenes`).set('Cookie', master).send({ name: 'Cripta' }).expect(201)).body
    const far = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ name: 'Urso', x: 0, y: 0, sceneId: scene.id }).expect(201)).body
    // O jogador nem vê a outra cena; o Mestre vê, mas os alvos precisam estar na cena da peça
    await use(targeted.id, [far.id]).expect(404)
    const masterUse = await http()
      .post(`/tables/${tableId}/rolls`)
      .set('Cookie', master)
      .send({ tokenId: token.id, skillId: targeted.id, skillOrigin: 'character', targetTokenIds: [far.id] })
      .expect(400)
    expect(masterUse.body.message).toBe('Os alvos precisam estar na mesma cena')
    expect((await row(token.id)).spark).toBeNull()
    // Sem alvos, a habilidade com alvos ainda pode ser usada (só a rolagem, como antes)
    const res = await use(targeted.id, []).expect(201)
    expect(res.body.roll.skill.targets).toBeUndefined()
  })

  it('aprimorada: põe o efeito do aprimoramento (ou o mesmo, se ele não tiver um)', async () => {
    const { player, tableId, characterId, token, wolfId, crowId } = await setup()
    const url = `/characters/${characterId}/skills`
    const burn = { name: 'Queimando', kind: 'DEBUFF', icon: 'burn', perTurn: -1, turns: 2 }
    const skill = (
      await http()
        .post(url)
        .set('Cookie', player)
        .send({
          name: 'Chama',
          description: 'Dano 1d4',
          sparkCost: 1,
          upgradeDescription: 'Dano 2d4',
          emberCost: 2,
          targeting: { roll: 'DANO', effect: burn, upgradeEffect: { ...burn, perTurn: -3, turns: 3, skipTurn: true } },
        })
        .expect(201)
    ).body
    expect(skill.targeting).toMatchObject({ effect: { turns: 2, perTurn: -1 }, upgradeEffect: { turns: 3, perTurn: -3, skipTurn: true } })
    const use = (skillId: number, upgrade: boolean, targetTokenIds: number[]) =>
      http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId: token.id, skillId, skillOrigin: 'character', upgrade, targetTokenIds })

    await use(skill.id, false, [wolfId]).expect(201)
    expect((await row(wolfId)).effects).toEqual([expect.objectContaining({ name: 'Queimando', turns: 2, perTurn: -1, skipTurn: false })])
    const upgraded = await use(skill.id, true, [crowId]).expect(201)
    expect(upgraded.body.text).toBe('Usou Chama (aprimorada). Alvos: Corvo.')
    expect(upgraded.body.roll.skill).toMatchObject({ upgraded: true, effect: { name: 'Queimando' } })
    expect((await row(crowId)).effects).toEqual([expect.objectContaining({ name: 'Queimando', turns: 3, perTurn: -3, skipTurn: true })])
    expect(await row(token.id)).toMatchObject({ spark: 8, embers: 3 })

    // Efeito só no aprimorado: o uso normal não tem alvos; o aprimorado põe o efeito
    const trap = (
      await http()
        .post(url)
        .set('Cookie', player)
        .send({ name: 'Laço', description: 'Prende', upgradeDescription: 'Prende de vez', emberCost: 1, targeting: { roll: 'NENHUM', upgradeEffect: STUN } })
        .expect(201)
    ).body
    expect((await use(trap.id, false, [wolfId]).expect(400)).body.message).toBe('Esta habilidade só tem alvos quando aprimorada')
    await use(trap.id, true, [wolfId]).expect(201)
    expect((await row(wolfId)).effects).toEqual([expect.objectContaining({ name: 'Queimando' }), expect.objectContaining({ name: 'Atordoado', skipTurn: true })])
  })

  it('salva, troca e tira os alvos; a passiva não tem alvos; recusa o que não é válido', async () => {
    const { player, characterId } = await setup()
    const url = `/characters/${characterId}/skills`
    await http().post(url).set('Cookie', player).send({ name: 'X', description: 'x', targeting: { roll: 'SOCO' } }).expect(400)
    const bad = await http().post(url).set('Cookie', player).send({ name: 'X', description: 'x', targeting: { roll: 'DANO', effect: { kind: 'DEBUFF' } } }).expect(400)
    expect(bad.body.message).toBe('Dê um nome ao efeito')
    await http().post(url).set('Cookie', player).send({ name: 'X', description: 'x', targeting: { roll: 'DANO', effect: { ...STUN, turns: 500 } } }).expect(400)

    const passive = (await http().post(url).set('Cookie', player).send({ name: 'Aura', type: 'PASSIVA', description: 'x', targeting: { roll: 'DANO' } }).expect(201)).body
    expect(passive.targeting).toBeNull()

    const skill = (await http().post(url).set('Cookie', player).send({ name: 'Raio', description: 'Dano 1d6', targeting: { roll: 'DANO' } }).expect(201)).body
    let updated = (await http().put(`${url}/${skill.id}`).set('Cookie', player).send({ targeting: { roll: 'CURA', effect: STUN } }).expect(200)).body
    expect(updated.targeting).toMatchObject({ roll: 'CURA', effect: { name: 'Atordoado' } })
    // Mudar só o nome mantém os alvos; virar passiva tira
    updated = (await http().put(`${url}/${skill.id}`).set('Cookie', player).send({ name: 'Raio forte' }).expect(200)).body
    expect(updated.targeting).toMatchObject({ roll: 'CURA' })
    updated = (await http().put(`${url}/${skill.id}`).set('Cookie', player).send({ targeting: null }).expect(200)).body
    expect(updated.targeting).toBeNull()
  })
})

describe('habilidade de classe com alvos', () => {
  it('a classe guarda os alvos, a cópia leva junto e o uso na mesa aplica nos alvos', async () => {
    const { player, tableId, characterId, token, wolfId } = await setup()
    const created = (
      await http()
        .post('/classes')
        .set('Cookie', player)
        .send({
          name: 'Domador',
          sparkAttribute: 'constitution',
          skills: [
            {
              name: 'Rede',
              description: 'Prende o alvo',
              sparkCost: 1,
              targeting: { roll: 'NENHUM', effect: { ...STUN, name: 'Preso' }, upgradeEffect: { ...STUN, name: 'Preso firme', turns: 2 } },
            },
          ],
        })
        .expect(201)
    ).body
    expect(created.skills[0].targeting).toMatchObject({ roll: 'NENHUM', effect: { name: 'Preso', skipTurn: true } })
    const copy = (await http().post(`/classes/${created.id}/copy`).set('Cookie', player).expect(201)).body
    expect(copy.skills[0].targeting).toMatchObject({ roll: 'NENHUM', effect: { name: 'Preso' }, upgradeEffect: { name: 'Preso firme', turns: 2 } })

    await prisma.character.update({ where: { id: characterId }, data: { classId: created.id } })
    const skillId = created.skills[0].id as number
    const res = await http()
      .post(`/tables/${tableId}/rolls`)
      .set('Cookie', player)
      .send({ tokenId: token.id, skillId, skillOrigin: 'class', targetTokenIds: [wolfId] })
      .expect(201)
    expect(res.body.text).toBe('Usou Rede. Alvos: Lobo.')
    expect(await row(wolfId)).toMatchObject({ hp: null, effects: [expect.objectContaining({ name: 'Preso', skipTurn: true })] })
  })
})
