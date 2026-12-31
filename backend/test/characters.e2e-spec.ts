import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { PrismaService } from '../src/prisma/prisma.service'
import { clearDatabase, createTestApp, createTestUser, ensureClass, ensureProficiency, loginAs, officialSystemId } from './helpers'

let app: INestApplication
let prisma: PrismaService
const http = () => request(app.getHttpServer())

beforeAll(async () => {
  ;({ app, prisma } = await createTestApp())
})

beforeEach(() => clearDatabase(prisma))

afterAll(() => app.close())

async function createCharacter(cookie: string[], body: Record<string, unknown> = {}) {
  const rpgClass = await ensureClass(prisma)
  const res = await http()
    .post('/characters')
    .set('Cookie', cookie)
    .send({ name: 'Aragorn', race: 'Humano', classId: rpgClass.id, ...body })
  expect(res.status).toBe(201)
  return res.body.id as number
}

describe('história longa', () => {
  /** ~300 KB, com acentos: acima do padrão de 100 KB do body-parser. */
  const LONG_HISTORY = 'Nasci em Lensy, uma cidade no norte da Zona Baixa. Não havia neve lá.\n'.repeat(4_200).trim()

  it('salva e devolve inteira na ficha; a lista leva só o começo', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const id = await createCharacter(cookie, { history: LONG_HISTORY })
    const rpgClass = await ensureClass(prisma)
    const edited = `${LONG_HISTORY}\nFim.`
    await http().put(`/characters/${id}`).set('Cookie', cookie).send({ name: 'Aragorn', race: 'Humano', classId: rpgClass.id, history: edited }).expect(200)

    const sheet = await http().get(`/characters/${id}`).set('Cookie', cookie).expect(200)
    expect(sheet.body.history).toBe(edited)
    const list = await http().get('/characters').set('Cookie', cookie).expect(200)
    expect(list.body.data[0].history).toBe(edited.slice(0, 1_000))
  })

  it('acima de 1 milhão de caracteres = 400; pedido grande demais = 413 com mensagem (e com CORS)', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const rpgClass = await ensureClass(prisma)
    const send = (history: string) => http().post('/characters').set('Cookie', cookie).set('Origin', 'http://localhost:5173').send({ name: 'X', race: 'Y', classId: rpgClass.id, history })

    const tooLong = await send('a'.repeat(1_000_001))
    expect(tooLong.status).toBe(400)
    expect(tooLong.body.message).toBe('A história pode ter até 1.000.000 caracteres')

    const tooBig = await send('a'.repeat(4 * 1024 * 1024 + 1))
    expect(tooBig.status).toBe(413)
    expect(tooBig.body.message).toBe('O texto é grande demais para salvar. Encurte um pouco e tente de novo.')
    expect(tooBig.headers['access-control-allow-origin']).toBeTruthy()
  })
})

describe('POST /characters', () => {
  it('cria personagem com ficha completa', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const prof = await ensureProficiency(prisma)

    const id = await createCharacter(cookie, {
      level: 2,
      personality: '  Calmo  ',
      strength: 16,
      power: 12,
      size: 14,
      proficiencies: [{ proficiencyId: prof.id, value: 7 }],
    })

    const saved = await prisma.character.findUnique({
      where: { id },
      include: { attributes: true, status: true, proficiencies: true },
    })
    expect(saved?.personality).toBe('Calmo') // espaços removidos
    expect(saved?.attributes?.strength).toBe(16)
    expect(saved?.attributes?.size).toBe(14)
    // Na criação, Vida, Alma e Movimento saem dos atributos
    // Vida (CON 10 + TAM 14) / 2 = 12 · Alma 12 × 12 = 144 · Movimento: FOR 16 > TAM 14, DES 10 < 14 → 8
    expect(saved?.status).toMatchObject({ vitality: 12, soul: 144, movement: 8 })
    expect(saved?.proficiencies).toHaveLength(1)
    expect(saved?.proficiencies[0].value).toBe(7)
  })

  it('na criação, calcula a Centelha e a Brasa no servidor', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')

    // Ashen: (CON 15 + POD 10) / 2 = 12,5 → 12 · Brasa: POD 10 ÷ 2 = 5
    const id = await createCharacter(cookie, { constitution: 15, strength: 30, power: 10 })

    const status = await prisma.characterStatus.findUnique({ where: { characterId: id } })
    expect(status?.spark).toBe(12)
    expect(status?.embers).toBe(5)
  })

  it('valores enviados na criação valem (ficha importada); fora do limite = 400', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const id = await createCharacter(cookie, { power: 10, spark: 30, embers: 8, vitality: 25 })
    expect(await prisma.characterStatus.findUnique({ where: { characterId: id } })).toMatchObject({ spark: 30, embers: 8, vitality: 25 })

    const rpgClass = await ensureClass(prisma)
    const bad = await http().post('/characters').set('Cookie', cookie).send({ name: 'X', race: 'Y', classId: rpgClass.id, soul: -1 })
    expect(bad.status).toBe(400)
    expect(bad.body.message).toBe('Status não pode ser negativo')
  })

  it('usa o atributo do arquétipo da classe (Lumen → Inteligência)', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const lumen = await ensureClass(prisma, 'LUMEN')

    const res = await http()
      .post('/characters')
      .set('Cookie', cookie)
      .send({ name: 'Maga', race: 'Elfa', classId: lumen.id, intelligence: 18, power: 14, strength: 2 })

    const status = await prisma.characterStatus.findUnique({ where: { characterId: res.body.id } })
    expect(status?.spark).toBe(16)
  })

  it('retorna 400 quando faltam campos obrigatórios', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')

    const res = await http().post('/characters').set('Cookie', cookie).send({ name: 'Sem raça e classe' })

    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Nome, raça e classe são obrigatórios')
  })

  it('retorna 400 para classe inexistente e perícia inexistente', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const rpgClass = await ensureClass(prisma)

    const badClass = await http()
      .post('/characters')
      .set('Cookie', cookie)
      .send({ name: 'X', race: 'Y', classId: 99999 })
    expect(badClass.status).toBe(400)
    expect(badClass.body.message).toBe('Escolha uma classe do sistema da ficha')

    const badProf = await http()
      .post('/characters')
      .set('Cookie', cookie)
      .send({ name: 'X', race: 'Y', classId: rpgClass.id, proficiencies: [{ proficiencyId: 99999, value: 1 }] })
    expect(badProf.status).toBe(400)
    expect(badProf.body.message).toBe('Perícia inválida')
  })

  it('retorna 401 sem autenticação', async () => {
    const res = await http().post('/characters').send({ name: 'Aragorn', race: 'Humano', classId: 1 })
    expect(res.status).toBe(401)
  })
})

describe('GET /characters', () => {
  it('lista apenas personagens do usuário logado', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const rpgClass = await ensureClass(prisma)
    const other = await createTestUser(prisma, { email: 'user2@test.com' })
    await prisma.character.create({
      data: { name: 'Do Outro', race: 'Elfo', classId: rpgClass.id, userId: other.id, systemId: await officialSystemId(prisma) },
    })
    await createCharacter(cookie, { name: 'Meu personagem' })

    const res = await http().get('/characters').set('Cookie', cookie)

    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0]).toMatchObject({ name: 'Meu personagem', class_name: 'Ashen', archetype: 'ASHEN' })
    // Recursos para o card da lista (a Centelha já vem calculada)
    expect(res.body.data[0].status).toMatchObject({ vitality: expect.any(Number), spark: expect.any(Number) })
  })

  it('pagina corretamente', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const rpgClass = await ensureClass(prisma)
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'char@test.com' } })
    const systemId = await officialSystemId(prisma)
    await prisma.character.createMany({
      data: ['P1', 'P2', 'P3'].map((name) => ({ name, race: 'Humano', classId: rpgClass.id, userId: user.id, systemId })),
    })

    const res = await http().get('/characters?page=2&limit=2').set('Cookie', cookie)

    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.pagination).toEqual({ total: 3, page: 2, limit: 2, totalPages: 2 })
  })

  it('recusa limite acima de 50', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const res = await http().get('/characters?limit=500').set('Cookie', cookie)
    expect(res.status).toBe(400)
  })

  it('busca pelo nome, sem diferenciar maiúsculas, com o total da busca', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const rpgClass = await ensureClass(prisma)
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'char@test.com' } })
    const other = await createTestUser(prisma, { email: 'user2@test.com' })
    const systemId = await officialSystemId(prisma)
    await prisma.character.createMany({
      data: [
        ...['Iris Vex', 'Brann'].map((name) => ({ name, race: 'Humano', classId: rpgClass.id, userId: user.id, systemId })),
        { name: 'Iris de outra pessoa', race: 'Humano', classId: rpgClass.id, userId: other.id, systemId },
      ],
    })

    const res = await http().get('/characters?search=%20iRIS%20').set('Cookie', cookie).expect(200)
    expect(res.body.data.map((c: { name: string }) => c.name)).toEqual(['Iris Vex'])
    expect(res.body.pagination).toMatchObject({ total: 1, page: 1, totalPages: 1 })
    // Busca vazia: todos
    expect((await http().get('/characters?search=').set('Cookie', cookie).expect(200)).body.pagination.total).toBe(2)
    // Longa demais: 400
    await http().get(`/characters?search=${'a'.repeat(61)}`).set('Cookie', cookie).expect(400)
  })
})

describe('GET /characters/:id', () => {
  it('retorna a ficha completa no formato esperado pelo frontend', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const id = await createCharacter(cookie, { name: 'Legolas' })

    const res = await http().get(`/characters/${id}`).set('Cookie', cookie)

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ name: 'Legolas', class_name: 'Ashen', archetype: 'ASHEN' })
    expect(res.body.sparkFormula).toBeDefined()
    expect(res.body.attributes).toBeDefined()
    expect(res.body.status).toBeDefined()
    expect(Array.isArray(res.body.skills)).toBe(true)
    expect(Array.isArray(res.body.proficiencies)).toBe(true)
  })

  it('não retorna personagem de outro usuário', async () => {
    const owner = await loginAs(app, prisma, 'user1@test.com')
    const id = await createCharacter(owner, { name: 'Privado' })
    const intruder = await loginAs(app, prisma, 'user2@test.com')

    const res = await http().get(`/characters/${id}`).set('Cookie', intruder)
    expect(res.status).toBe(404)
  })

  it('retorna 400 para id inválido', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const res = await http().get('/characters/abc').set('Cookie', cookie)
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('ID inválido')
  })
})

describe('PUT /characters/:id', () => {
  it('atualiza a ficha sem recalcular os status e permite apagar textos opcionais', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const rpgClass = await ensureClass(prisma)
    const id = await createCharacter(cookie, { personality: 'Calmo', strength: 10, power: 10 })

    const res = await http()
      .put(`/characters/${id}`)
      .set('Cookie', cookie)
      .send({ name: 'Aragorn II', race: 'Humano', classId: rpgClass.id, constitution: 20, power: 14 })

    expect(res.status).toBe(200)
    expect(res.body.message).toBe('Personagem atualizado')

    const saved = await prisma.character.findUnique({ where: { id }, include: { status: true } })
    expect(saved?.name).toBe('Aragorn II')
    expect(saved?.personality).toBeNull() // antes não era possível apagar
    // Depois da criação, mudar os atributos não recalcula: continua (CON 10 + POD 10) / 2 = 10 e 10 ÷ 2 = 5
    expect(saved?.status).toMatchObject({ spark: 10, embers: 5 })

    // O jogador edita os status à mão
    await http()
      .put(`/characters/${id}`)
      .set('Cookie', cookie)
      .send({ name: 'Aragorn II', race: 'Humano', classId: rpgClass.id, constitution: 20, power: 14, vitality: 40, spark: 18, embers: 9, soul: 300, movement: 10 })
      .expect(200)
    expect(await prisma.characterStatus.findUnique({ where: { characterId: id } })).toMatchObject({ vitality: 40, spark: 18, embers: 9, soul: 300, movement: 10 })
  })

  it('não atualiza personagem de outro usuário', async () => {
    const owner = await loginAs(app, prisma, 'user1@test.com')
    const rpgClass = await ensureClass(prisma)
    const id = await createCharacter(owner, { name: 'Original' })
    const intruder = await loginAs(app, prisma, 'user2@test.com')

    const res = await http()
      .put(`/characters/${id}`)
      .set('Cookie', intruder)
      .send({ name: 'Hackeado', race: 'X', classId: rpgClass.id })

    expect(res.status).toBe(404)
    expect((await prisma.character.findUnique({ where: { id } }))?.name).toBe('Original')
  })
})

describe('DELETE /characters/:id', () => {
  it('deleta personagem do usuário logado (e dados relacionados)', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const id = await createCharacter(cookie)

    const res = await http().delete(`/characters/${id}`).set('Cookie', cookie)

    expect(res.status).toBe(200)
    expect(await prisma.character.findUnique({ where: { id } })).toBeNull()
    expect(await prisma.characterStatus.findUnique({ where: { characterId: id } })).toBeNull()
  })

  it('não deleta personagem de outro usuário', async () => {
    const owner = await loginAs(app, prisma, 'user1@test.com')
    const id = await createCharacter(owner)
    const intruder = await loginAs(app, prisma, 'user2@test.com')

    const res = await http().delete(`/characters/${id}`).set('Cookie', intruder)

    expect(res.status).toBe(404)
    expect(await prisma.character.findUnique({ where: { id } })).not.toBeNull()
  })
})

describe('Habilidades do personagem', () => {
  async function setupOwnerWithSkill(email: string) {
    const cookie = await loginAs(app, prisma, email)
    const characterId = await createCharacter(cookie, { name: `Herói ${email}` })
    const skill = await http()
      .post(`/characters/${characterId}/skills`)
      .set('Cookie', cookie)
      .send({ name: 'Golpe', description: 'Um golpe forte', sparkCost: 2 })
    expect(skill.status).toBe(201)
    return { cookie, characterId, skillId: skill.body.id as number }
  }

  it('sem tipo, cria habilidade do tipo Ação', async () => {
    const { skillId } = await setupOwnerWithSkill('dono@test.com')
    const skill = await prisma.characterSkill.findUnique({ where: { id: skillId } })
    expect(skill).toMatchObject({ type: 'ATIVA_ACAO', sparkCost: 2, emberCost: 0 })
  })

  it('o jogador escolhe o tipo (movimento, reação, ação bônus, passiva) e pode trocar depois', async () => {
    const { cookie, characterId, skillId } = await setupOwnerWithSkill('dono@test.com')
    const url = `/characters/${characterId}/skills`
    const moving = await http().post(url).set('Cookie', cookie).send({ name: 'Salto', description: 'Pula longe', type: 'ATIVA_MOVIMENTO' }).expect(201)
    expect(moving.body.type).toBe('ATIVA_MOVIMENTO')

    const edited = await http().put(`${url}/${skillId}`).set('Cookie', cookie).send({ type: 'PASSIVA' }).expect(200)
    expect(edited.body).toMatchObject({ type: 'PASSIVA', name: 'Golpe' })

    const invalid = await http().post(url).set('Cookie', cookie).send({ name: 'X', description: 'Y', type: 'LIVRE' }).expect(400)
    expect(invalid.body.message).toBe('Tipo de habilidade inválido')
  })

  it('exige nome e descrição', async () => {
    const cookie = await loginAs(app, prisma, 'dono@test.com')
    const characterId = await createCharacter(cookie)

    const res = await http().post(`/characters/${characterId}/skills`).set('Cookie', cookie).send({ name: 'Só nome' })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Nome e descrição são obrigatórios')
  })

  it('dono edita (parcialmente) e remove a própria habilidade', async () => {
    const { cookie, characterId, skillId } = await setupOwnerWithSkill('dono@test.com')

    const update = await http()
      .put(`/characters/${characterId}/skills/${skillId}`)
      .set('Cookie', cookie)
      .send({ name: 'Golpe Fantasma' })
    expect(update.status).toBe(200)
    expect(update.body).toMatchObject({ name: 'Golpe Fantasma', description: 'Um golpe forte', sparkCost: 2 })

    const remove = await http().delete(`/characters/${characterId}/skills/${skillId}`).set('Cookie', cookie)
    expect(remove.status).toBe(200)
    expect(await prisma.characterSkill.findUnique({ where: { id: skillId } })).toBeNull()
  })

  it('bloqueia edição/remoção de habilidade de outro usuário via o próprio personagem (IDOR)', async () => {
    const victim = await setupOwnerWithSkill('vitima@test.com')
    const attacker = await setupOwnerWithSkill('atacante@test.com')

    const update = await http()
      .put(`/characters/${attacker.characterId}/skills/${victim.skillId}`)
      .set('Cookie', attacker.cookie)
      .send({ name: 'Hackeado', description: 'Hackeado' })
    const remove = await http()
      .delete(`/characters/${attacker.characterId}/skills/${victim.skillId}`)
      .set('Cookie', attacker.cookie)

    expect(update.status).toBe(404)
    expect(remove.status).toBe(404)
    expect((await prisma.characterSkill.findUnique({ where: { id: victim.skillId } }))?.name).toBe('Golpe')
  })

  it('retorna 400 para ids inválidos', async () => {
    const { cookie, characterId } = await setupOwnerWithSkill('dono@test.com')
    expect((await http().delete(`/characters/${characterId}/skills/abc`).set('Cookie', cookie)).status).toBe(400)
    expect((await http().delete('/characters/abc/skills/1').set('Cookie', cookie)).status).toBe(400)
  })
})

describe('POST /characters/:id/photo', () => {
  it('retorna 400 sem arquivo', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const id = await createCharacter(cookie)

    const res = await http().post(`/characters/${id}/photo`).set('Cookie', cookie)
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Nenhuma imagem enviada')
  })

  it('recusa formato não suportado', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const id = await createCharacter(cookie)

    const res = await http()
      .post(`/characters/${id}/photo`)
      .set('Cookie', cookie)
      .attach('photo', Buffer.from('GIF89a'), { filename: 'a.gif', contentType: 'image/gif' })

    expect(res.status).toBe(400)
    expect(res.body.message).toContain('Formato de imagem não suportado')
  })

  it('sem Supabase, salva a foto em disco e a serve em /uploads', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const id = await createCharacter(cookie)

    const res = await http()
      .post(`/characters/${id}/photo`)
      .set('Cookie', cookie)
      .attach('photo', Buffer.from('fake-png'), { filename: 'a.png', contentType: 'image/png' })

    expect(res.status).toBe(200)
    expect(res.body.photoUrl).toMatch(new RegExp(`/uploads/characters/\\d+/${id}/photo\\.png\\?v=\\d+$`))

    const path = new URL(res.body.photoUrl).pathname
    const file = await http().get(path)
    expect(file.status).toBe(200)
    expect(file.headers['content-type']).toBe('image/png')
    expect(file.headers['x-content-type-options']).toBe('nosniff')

    const character = await http().get(`/characters/${id}`).set('Cookie', cookie)
    expect(character.body.photoUrl).toBe(res.body.photoUrl)
  })
})

describe('NPCs ficam fora das fichas', () => {
  it('o tipo e a ficha de NPC antigos são ignorados: toda ficha é de jogador (NPCs em /npcs)', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const id = await createCharacter(cookie, { name: 'Velho Tomé', kind: 'NPC', npc: { secrets: ['x'] } })
    const res = await http().get(`/characters/${id}`).set('Cookie', cookie).expect(200)
    expect(res.body).not.toHaveProperty('kind')
    expect(res.body).not.toHaveProperty('npc')
    const list = await http().get('/characters?kind=NPC').set('Cookie', cookie).expect(200)
    expect(list.body.data.map((c: { name: string }) => c.name)).toEqual(['Velho Tomé'])
  })
})

describe('fichas por sistema de RPG', () => {
  async function homebrew(cookie: string[], body: Record<string, unknown> = {}) {
    const res = await http().post('/systems').set('Cookie', cookie).send({ name: 'Cthulhu caseiro', ...body }).expect(201)
    return res.body.id as number
  }

  it('sem sistema, a ficha é do oficial; com sistema, do escolhido (e volta no detalhe e na lista)', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const official = await officialSystemId(prisma)
    const mine = await homebrew(cookie)
    const a = await createCharacter(cookie, { name: 'Iris' })
    const b = await createCharacter(cookie, { name: 'Tomé', systemId: mine })

    expect((await http().get(`/characters/${a}`).set('Cookie', cookie)).body.system).toEqual({ id: official, name: 'RPG Maker', key: 'RPGMAKER', sheetFields: [], baseParts: ['ARQUETIPO', 'ATRIBUTOS', 'PERICIAS', 'HABILIDADES'], lifeField: null })
    expect((await http().get(`/characters/${b}`).set('Cookie', cookie)).body.system).toEqual({ id: mine, name: 'Cthulhu caseiro', key: null, sheetFields: [], baseParts: ['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'], lifeField: null })

    const only = await http().get(`/characters?systemId=${mine}`).set('Cookie', cookie).expect(200)
    expect(only.body.data.map((c: { name: string }) => c.name)).toEqual(['Tomé'])
    expect(only.body.data[0].system).toEqual({ id: mine, name: 'Cthulhu caseiro', key: null, baseParts: ['ATRIBUTOS', 'PERICIAS', 'HABILIDADES'] })
  })

  it('não usa o sistema privado de outra pessoa; manter o mesmo na edição sempre vale', async () => {
    const owner = await loginAs(app, prisma, 'dono@test.com')
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const rpgClass = await ensureClass(prisma)
    const foreign = await homebrew(owner, { isPublic: true })
    const id = await createCharacter(cookie, { systemId: foreign })

    // O dono fecha o sistema: a ficha continua nele e pode ser editada
    await http().patch(`/systems/${foreign}`).set('Cookie', owner).send({ isPublic: false }).expect(200)
    const body = { name: 'Aragorn', race: 'Humano', classId: rpgClass.id }
    await http().put(`/characters/${id}`).set('Cookie', cookie).send({ ...body, systemId: foreign }).expect(200)
    await http().put(`/characters/${id}`).set('Cookie', cookie).send(body).expect(200)
    expect((await prisma.character.findUniqueOrThrow({ where: { id } })).systemId).toBe(foreign)

    // Mas não dá para escolher um privado alheio para outra ficha
    await http().post('/characters').set('Cookie', cookie).send({ ...body, systemId: foreign }).expect(400)
    await http().post('/characters').set('Cookie', cookie).send({ ...body, systemId: 999999 }).expect(400)
  })

  it('o sistema com fichas não pode ser excluído', async () => {
    const cookie = await loginAs(app, prisma, 'char@test.com')
    const mine = await homebrew(cookie)
    const id = await createCharacter(cookie, { systemId: mine })
    const res = await http().delete(`/systems/${mine}`).set('Cookie', cookie).expect(409)
    expect(res.body.message).toContain('1 ficha')
    await http().delete(`/characters/${id}`).set('Cookie', cookie).expect(200)
    await http().delete(`/systems/${mine}`).set('Cookie', cookie).expect(204)
  })
})
