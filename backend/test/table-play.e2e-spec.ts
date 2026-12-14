import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, ensureClass, ensureProficiency, loginAs } from './helpers'

let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

/** Mestre + jogador; o jogador tem um personagem com Investigação 7 no tabuleiro. */
async function setup() {
  const master = await loginAs(app, prisma, 'mestre@test.com')
  const player = await loginAs(app, prisma, 'jogador@test.com')
  const outsider = await loginAs(app, prisma, 'fora@test.com')
  const table = (await http().post('/tables').set('Cookie', master).send({ name: 'Mesa' }).expect(201)).body as {
    id: number
    inviteCode: string
  }
  await http().post('/tables/join').set('Cookie', player).send({ code: table.inviteCode }).expect(200)

  const rpgClass = await ensureClass(prisma)
  const prof = await ensureProficiency(prisma)
  const character = (
    await http()
      .post('/characters')
      .set('Cookie', player)
      .send({ name: 'Iris', race: 'Humana', classId: rpgClass.id, proficiencies: [{ proficiencyId: prof.id, value: 7 }] })
      .expect(201)
  ).body as { id: number }
  const token = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', player).send({ characterId: character.id, x: 0, y: 0 }).expect(201))
    .body as { id: number }
  const wolf = (await http().post(`/tables/${table.id}/tokens`).set('Cookie', master).send({ name: 'Lobo', x: 3, y: 0 }).expect(201))
    .body as { id: number }
  return { master, player, outsider, tableId: table.id, tokenId: token.id, wolfId: wolf.id, profId: prof.id, characterId: character.id }
}

describe('chat', () => {
  it('membros mandam e leem mensagens, em ordem; quem não é membro recebe 404', async () => {
    const { master, player, outsider, tableId } = await setup()
    await http().post(`/tables/${tableId}/messages`).set('Cookie', master).send({ text: '  Bem-vindos!  ' }).expect(201)
    const sent = await http().post(`/tables/${tableId}/messages`).set('Cookie', player).send({ text: 'Oi, Mestre' })
    expect(sent.body).toMatchObject({ text: 'Oi, Mestre', roll: null, authorName: expect.any(String) })

    const list = await http().get(`/tables/${tableId}/messages`).set('Cookie', player).expect(200)
    expect(list.body.map((m: { text: string }) => m.text)).toEqual(['Bem-vindos!', 'Oi, Mestre'])

    await http().get(`/tables/${tableId}/messages`).set('Cookie', outsider).expect(404)
    await http().post(`/tables/${tableId}/messages`).set('Cookie', outsider).send({ text: 'x' }).expect(404)
  })

  it('fala em nome de uma peça sua (e não de peça alheia)', async () => {
    const { player, tableId, tokenId, wolfId } = await setup()
    const res = await http().post(`/tables/${tableId}/messages`).set('Cookie', player).send({ text: 'usou Lâmina', tokenId })
    expect(res.body).toMatchObject({ characterName: 'Iris', text: 'usou Lâmina' })
    await http().post(`/tables/${tableId}/messages`).set('Cookie', player).send({ text: 'uivo', tokenId: wolfId }).expect(403)
  })

  it('valida o texto e pagina com `before`', async () => {
    const { master, tableId } = await setup()
    await http().post(`/tables/${tableId}/messages`).set('Cookie', master).send({ text: '   ' }).expect(400)
    await http().post(`/tables/${tableId}/messages`).set('Cookie', master).send({ text: 'x'.repeat(501) }).expect(400)

    for (const text of ['1', '2', '3']) await http().post(`/tables/${tableId}/messages`).set('Cookie', master).send({ text })
    const all = (await http().get(`/tables/${tableId}/messages`).set('Cookie', master)).body as { id: number; text: string }[]
    const older = await http().get(`/tables/${tableId}/messages?before=${all[2]!.id}`).set('Cookie', master).expect(200)
    expect(older.body.map((m: { text: string }) => m.text)).toEqual(['1', '2'])
  })
})

describe('rolagens', () => {
  it('rolagem livre: o servidor calcula e publica no chat', async () => {
    const { player, tableId } = await setup()
    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ formula: '2d6 + 3', label: 'Dano' })
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ text: 'Dano', characterName: null, roll: { formula: '2d6+3' } })
    expect(res.body.roll.total).toBeGreaterThanOrEqual(5)
    expect(res.body.roll.total).toBeLessThanOrEqual(15)
  })

  it('rolagem repetida (3#1d20+3): uma mensagem com os três resultados', async () => {
    const { player, tableId } = await setup()
    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ formula: '3#1d20+3', label: 'Ataques' }).expect(201)
    expect(res.body).toMatchObject({ text: 'Ataques', roll: { formula: '3#1d20+3' } })
    const repeat = res.body.roll.repeat as { formula: string; total: number }[]
    expect(repeat).toHaveLength(3)
    for (const r of repeat) {
      expect(r.formula).toBe('1d20+3')
      expect(r.total).toBeGreaterThanOrEqual(4)
      expect(r.total).toBeLessThanOrEqual(23)
    }
    // Sem nome: o texto da mensagem é a própria fórmula
    expect((await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ formula: '2#1d6' }).expect(201)).body.text).toBe('2#1d6')
    const tooMany = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ formula: '21#1d20' }).expect(400)
    expect(tooMany.body.message).toBe('Repita de 1 a 20 vezes')
  })

  it('fórmula inválida → 400 com mensagem amigável', async () => {
    const { player, tableId } = await setup()
    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ formula: '2d6++3' })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Faltou algo entre os sinais da rolagem')
  })

  it('teste de perícia: 1d20 contra a tabela do valor da ficha (o valor vem do servidor)', async () => {
    const { player, tableId, tokenId, profId } = await setup()
    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, proficiencyId: profId, formula: '1d1000' })
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ text: 'Investigação', characterName: 'Iris', roll: { formula: '1d20' } })
    // Valor 7 → Normal 14+, Bom 18+, Extremo 20
    const test = res.body.roll.test
    expect(test).toMatchObject({
      kind: 'PERICIA',
      name: 'Investigação',
      value: 7,
      mode: 'NORMAL',
      rule: 'D20_TABELA',
      thresholds: { normal: 14, good: 18, extreme: 20 },
    })
    expect(test.natural).toBe(res.body.roll.total)
    expect(['CRITICO', 'EXTREMO', 'BOM', 'NORMAL', 'FRACASSO', 'DESASTRE']).toContain(test.outcome)
  })

  it('teste de atributo com vantagem: 2d20, fica o maior', async () => {
    const { player, tableId, tokenId } = await setup()
    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, attribute: 'strength', mode: 'VANTAGEM' }).expect(201)
    expect(res.body).toMatchObject({ text: 'Força', roll: { formula: '2d20kh1', test: { kind: 'ATRIBUTO', value: 10, mode: 'VANTAGEM' } } })
    expect(res.body.roll.test.natural).toBe(Math.max(...res.body.roll.terms[0].rolls))
  })

  it('o teste segue a regra do sistema da mesa', async () => {
    const { master, player, tableId, tokenId, profId } = await setup()
    const useRule = async (testRule: string) => {
      const system = (await http().post('/systems').set('Cookie', master).send({ name: testRule, testRule }).expect(201)).body
      await http().patch(`/tables/${tableId}`).set('Cookie', master).send({ systemId: system.id }).expect(200)
    }
    const rollProf = (mode = 'NORMAL') =>
      http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, proficiencyId: profId, mode }).expect(201)

    // d20 + valor: soma o 7; só 20/1 naturais decidem
    await useRule('D20_MAIS_VALOR')
    let res = await rollProf()
    expect(res.body.roll).toMatchObject({ formula: '1d20+7', test: { rule: 'D20_MAIS_VALOR', thresholds: null } })
    expect(res.body.roll.total).toBe(res.body.roll.test.natural + 7)
    if (res.body.roll.test.natural > 1 && res.body.roll.test.natural < 20) expect(res.body.roll.test.outcome).toBeNull()

    // d100: vantagem fica com o menor; limites até 7 / 3 / 1
    await useRule('D100_ABAIXO')
    res = await rollProf('VANTAGEM')
    expect(res.body.roll).toMatchObject({ formula: '2d100kl1', test: { rule: 'D100_ABAIXO', thresholds: { normal: 7, good: 3, extreme: 1 } } })
    expect(res.body.roll.test.natural).toBe(Math.min(...res.body.roll.terms[0].rolls))

    // 2d6 + valor por faixas: com 7 nunca fracassa
    await useRule('DADOS_2D6')
    res = await rollProf()
    expect(res.body.roll).toMatchObject({ formula: '2d6+7', test: { rule: 'DADOS_2D6' } })
    expect(['SUCESSO', 'PARCIAL']).toContain(res.body.roll.test.outcome)
  })

  it('teste exige modo e atributo válidos e uma peça sua (ou o Mestre)', async () => {
    const { master, player, tableId, tokenId, wolfId, profId } = await setup()
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, proficiencyId: profId, mode: 'SORTE' }).expect(400)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, attribute: 'charm' }).expect(400)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId: wolfId, formula: '1d20' }).expect(403)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: wolfId, attribute: 'strength' }).expect(400)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId, proficiencyId: profId, mode: 'DESVANTAGEM' }).expect(201)
    const wolf = await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: wolfId, formula: '1d6', label: 'Mordida' })
    expect(wolf.body).toMatchObject({ characterName: 'Lobo', text: 'Mordida' })
  })
})

describe('usar habilidade', () => {
  it('gasta a Centelha e rola o dano da descrição, sem teste (habilidades não falham)', async () => {
    const { player, tableId, tokenId, characterId } = await setup()
    const skill = (
      await http()
        .post(`/characters/${characterId}/skills`)
        .set('Cookie', player)
        .send({ name: 'Golpe Brutal', description: 'Golpe com tudo. Dano 1d8+2.', sparkCost: 3 })
        .expect(201)
    ).body as { id: number }

    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, skillId: skill.id, skillOrigin: 'character' }).expect(201)
    // Ashen: CON 10 + POD 10 → Centelha 10, sobra 7
    expect(res.body).toMatchObject({ text: 'Usou Golpe Brutal', characterName: 'Iris' })
    // A rolagem da mensagem é o próprio dano; não há teste
    expect(res.body.roll).toMatchObject({ formula: '1d8+2' })
    expect(res.body.roll.test).toBeUndefined()
    expect(res.body.roll.total).toBeGreaterThanOrEqual(3)
    expect(res.body.roll.total).toBeLessThanOrEqual(10)
    expect(res.body.roll.skill).toEqual({ name: 'Golpe Brutal', sparkCost: 3, damageFormula: '1d8+2' })
    expect((await prisma.tableToken.findUniqueOrThrow({ where: { id: tokenId } })).spark).toBe(7)
  })

  it('sem dado na descrição: só gasta a Centelha (rolagem vazia)', async () => {
    const { player, tableId, tokenId, characterId } = await setup()
    const url = `/characters/${characterId}/skills`
    const skill = (await http().post(url).set('Cookie', player).send({ name: 'Expulsão', description: 'Afasta o inimigo', sparkCost: 2 }).expect(201)).body
    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, skillId: skill.id, skillOrigin: 'character' }).expect(201)
    expect(res.body.roll).toEqual({ formula: '', terms: [], total: 0, skill: { name: 'Expulsão', sparkCost: 2, damageFormula: null } })
    expect((await prisma.tableToken.findUniqueOrThrow({ where: { id: tokenId } })).spark).toBe(8)
  })

  it('aprimorada: gasta Centelha e Brasa e rola o dano do aprimoramento', async () => {
    const { player, tableId, tokenId, characterId } = await setup()
    // A Brasa calculada seria 5 (POD 10 ÷ 2); fica 3 para testar a falta dela
    await prisma.characterStatus.update({ where: { characterId }, data: { embers: 3 } })
    const skill = (
      await http()
        .post(`/characters/${characterId}/skills`)
        .set('Cookie', player)
        .send({ name: 'Chama', description: 'Dano 1d6', sparkCost: 2, upgradeDescription: 'Explode: 2d6+1', emberCost: 2 })
        .expect(201)
    ).body as { id: number }

    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, skillId: skill.id, skillOrigin: 'character', upgrade: true }).expect(201)
    expect(res.body.text).toBe('Usou Chama (aprimorada)')
    expect(res.body.roll.skill).toEqual({ name: 'Chama', sparkCost: 2, damageFormula: '2d6+1', upgraded: true, emberCost: 2 })
    expect(res.body.roll).toMatchObject({ formula: '2d6+1' })
    const token = await prisma.tableToken.findUniqueOrThrow({ where: { id: tokenId } })
    expect(token).toMatchObject({ spark: 8, embers: 1 })

    // Sobrou 1 de Brasa: aprimorar de novo é recusado e nada é gasto
    const again = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, skillId: skill.id, skillOrigin: 'character', upgrade: true }).expect(400)
    expect(again.body.message).toBe('Brasa insuficiente')
    expect(await prisma.tableToken.findUniqueOrThrow({ where: { id: tokenId } })).toMatchObject({ spark: 8, embers: 1 })

    // A Brasa da peça também é editável (como a Centelha)
    const edited = await http().patch(`/tables/${tableId}/tokens/${tokenId}`).set('Cookie', player).send({ embers: 3 }).expect(200)
    expect(edited.body).toMatchObject({ embers: 3, maxEmbers: 3 })
  })

  it('sem Centelha suficiente ou passiva: não usa (e não gasta)', async () => {
    const { player, tableId, tokenId, characterId } = await setup()
    const url = `/characters/${characterId}/skills`
    const big = (await http().post(url).set('Cookie', player).send({ name: 'Cataclismo', description: 'Tudo explode', sparkCost: 11 }).expect(201)).body
    const res = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, skillId: big.id, skillOrigin: 'character' }).expect(400)
    expect(res.body.message).toBe('Centelha insuficiente')
    expect((await prisma.tableToken.findUniqueOrThrow({ where: { id: tokenId } })).spark).toBeNull()

    const rpgClass = await prisma.rPGClass.findFirstOrThrow()
    const passive = await prisma.skill.upsert({
      where: { classId_name: { classId: rpgClass.id, name: 'Pele Dura' } },
      update: {},
      create: { name: 'Pele Dura', type: 'PASSIVA', description: 'Reduz 2', classId: rpgClass.id },
    })
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, skillId: passive.id, skillOrigin: 'class' }).expect(400)
  })

  it('habilidade de outro personagem ou de outra classe: 404; criatura não usa', async () => {
    const { master, player, tableId, tokenId, wolfId } = await setup()
    const other = await ensureClass(prisma, 'LUMEN')
    const foreign = await prisma.skill.upsert({
      where: { classId_name: { classId: other.id, name: 'Raio' } },
      update: {},
      create: { name: 'Raio', type: 'ATIVA_ACAO', description: 'Dano 1d6', classId: other.id },
    })
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, skillId: foreign.id, skillOrigin: 'class' }).expect(404)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, skillId: 999999, skillOrigin: 'character' }).expect(404)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', master).send({ tokenId: wolfId, skillId: foreign.id, skillOrigin: 'class' }).expect(404)
    await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, skillId: foreign.id }).expect(400)
  })
})

describe('ficha na mesa', () => {
  it('dono e Mestre mudam os máximos (Vida, Centelha, Brasa, Alma, Movimento); a peça recebe o máximo novo', async () => {
    const { master, player, outsider, tableId, tokenId, wolfId, characterId } = await setup()
    const url = `/tables/${tableId}/tokens/${tokenId}/sheet-status`
    const mine = await http().put(url).set('Cookie', player).send({ vitality: 22, spark: 15 }).expect(200)
    expect(mine.body).toMatchObject({ vitality: 22, spark: 15 })
    const byMaster = await http().put(url).set('Cookie', master).send({ embers: 9, soul: 200, movement: 10 }).expect(200)
    expect(byMaster.body).toEqual({ vitality: 22, spark: 15, embers: 9, soul: 200, movement: 10 })
    expect(await prisma.characterStatus.findUnique({ where: { characterId } })).toMatchObject({ vitality: 22, spark: 15, embers: 9 })

    const sheet = await http().get(`/tables/${tableId}/tokens/${tokenId}/sheet`).set('Cookie', master).expect(200)
    expect(sheet.body.status).toMatchObject({ vitality: 22, spark: 15, embers: 9, soul: 200, movement: 10 })
    const board = await http().get(`/tables/${tableId}`).set('Cookie', master).expect(200)
    const token = (board.body.board.tokens as { id: number; maxHp: number; maxSpark: number }[]).find((t) => t.id === tokenId)
    expect(token).toMatchObject({ maxHp: 22, maxSpark: 15 })

    await http().put(url).set('Cookie', outsider).send({ vitality: 1 }).expect(404)
    await http().put(url).set('Cookie', player).send({}).expect(400)
    await http().put(url).set('Cookie', player).send({ vitality: -1 }).expect(400)
    await http().put(`/tables/${tableId}/tokens/${wolfId}/sheet-status`).set('Cookie', master).send({ vitality: 5 }).expect(404)
  })
  it('dono e Mestre veem a ficha; outro jogador não; criatura não tem ficha', async () => {
    const { master, player, tableId, tokenId, wolfId } = await setup()
    const res = await http().get(`/tables/${tableId}/tokens/${tokenId}/sheet`).set('Cookie', player).expect(200)
    expect(res.body).toMatchObject({ name: 'Iris', inventory: '', macros: [], proficiencies: [{ name: 'Investigação', value: 7 }] })
    expect(res.body.attributes).toMatchObject({ strength: 10, size: 10 })
    // FOR 10 + TAM 10 = 20 → sem Dano Extra
    expect(res.body.derived).toEqual({ damageBonus: null })
    await http().get(`/tables/${tableId}/tokens/${tokenId}/sheet`).set('Cookie', master).expect(200)
    await http().get(`/tables/${tableId}/tokens/${wolfId}/sheet`).set('Cookie', master).expect(404)

    const other = await loginAs(app, prisma, 'outro@test.com')
    const code = (await prisma.gameTable.findUniqueOrThrow({ where: { id: tableId } })).inviteCode
    await http().post('/tables/join').set('Cookie', other).send({ code }).expect(200)
    await http().get(`/tables/${tableId}/tokens/${tokenId}/sheet`).set('Cookie', other).expect(403)
  })

  it('NPC na mesa: a peça diz que é NPC; a ficha de NPC só vai para o dono (Mestre)', async () => {
    const { master, player, tableId } = await setup()
    const rpgClass = await ensureClass(prisma)
    const npc = (
      await http()
        .post('/characters')
        .set('Cookie', master)
        .send({ name: 'Tomé', race: 'Humano', classId: rpgClass.id, kind: 'NPC', npc: { secrets: ['Trai o grupo'] } })
        .expect(201)
    ).body as { id: number }
    const token = (await http().post(`/tables/${tableId}/tokens`).set('Cookie', master).send({ characterId: npc.id, x: 5, y: 5 }).expect(201))
      .body as { id: number; character: { kind: string } }
    expect(token.character.kind).toBe('NPC')

    const sheet = await http().get(`/tables/${tableId}/tokens/${token.id}/sheet`).set('Cookie', master).expect(200)
    expect(sheet.body).toMatchObject({ kind: 'NPC', npc: { secrets: ['Trai o grupo'] } })
    await http().get(`/tables/${tableId}/tokens/${token.id}/sheet`).set('Cookie', player).expect(403)
    const board = await http().get(`/tables/${tableId}`).set('Cookie', player).expect(200)
    expect(JSON.stringify(board.body)).not.toContain('Trai o grupo')
  })

  it('inventário em texto: salva e volta; limite de tamanho', async () => {
    const { player, tableId, tokenId, characterId } = await setup()
    const url = `/tables/${tableId}/tokens/${tokenId}/inventory`
    await http().put(url).set('Cookie', player).send({ inventory: 'Corda (10 m)\nLanterna' }).expect(200)
    const saved = await prisma.character.findUniqueOrThrow({ where: { id: characterId } })
    expect(saved.inventory).toBe('Corda (10 m)\nLanterna')
    await http().put(url).set('Cookie', player).send({ inventory: 'x'.repeat(5001) }).expect(400)
  })

  it('rolagens prontas: cria (fórmula validada), rola e apaga', async () => {
    const { player, tableId, tokenId } = await setup()
    const base = `/tables/${tableId}/tokens/${tokenId}/macros`
    await http().post(base).set('Cookie', player).send({ name: 'Espada', formula: 'banana' }).expect(400)
    const macro = (await http().post(base).set('Cookie', player).send({ name: 'Espada', formula: '1D8 + 2' }).expect(201)).body
    expect(macro).toMatchObject({ name: 'Espada', formula: '1d8+2' })

    const rolled = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, macroId: macro.id })
    expect(rolled.body).toMatchObject({ text: 'Espada', roll: { formula: '1d8+2' } })

    await http().delete(`${base}/${macro.id}`).set('Cookie', player).expect(204)
    await http().delete(`${base}/${macro.id}`).set('Cookie', player).expect(404)

    // Rolagem pronta repetida (ataques múltiplos)
    const multi = (await http().post(base).set('Cookie', player).send({ name: 'Rajada', formula: '2 # 1d20+3' }).expect(201)).body
    expect(multi.formula).toBe('2#1d20+3')
    const burst = await http().post(`/tables/${tableId}/rolls`).set('Cookie', player).send({ tokenId, macroId: multi.id }).expect(201)
    expect(burst.body.roll.repeat).toHaveLength(2)
  })
})
