const request = require('supertest');
const app = require('../app');
const prisma = require('../lib/prisma');
const { createTestUser, clearDatabase } = require('./helpers/testUser');

// Função auxiliar para realizar login e obter o token de autenticação
async function loginAndGetToken(email = 'char@test.com') {
    await createTestUser({ email, verified: true });

    const res = await request(app)
        .post('/auth/login')
        .send({ email, password: 'senha123' });

    return res.headers['set-cookie']
}

// Garante uma classe válida para criar personagens.
// `archetype` é único e obrigatório desde os arquétipos v2, por isso upsert.
async function createTestClass() {
    return prisma.rPGClass.upsert({
        where: { archetype: 'ASHEN' },
        update: {},
        create: {
            name: 'Ashen',
            description: 'Classe de teste',
            archetype: 'ASHEN',
            sparkFormula: 'FOR+POD/2'
        }
    })
}

beforeEach(async () => {
    await clearDatabase();
})

afterAll(async () => {
    await prisma.$disconnect();
})


describe('POST /characters', () => {
    test('Deve criar um personagem com dados válidos', async () => {
        const cookie = await loginAndGetToken();
        const rpgClass = await createTestClass();

        const response = await request(app)
            .post('/characters')
            .set('Cookie', cookie)
            .send({
                name: 'Aragorn',
                race: 'Humano',
                classId: rpgClass.id,
                level: 4,
                experience: 100,
            })

        expect(response.status).toBe(201);
        expect(response.body.id).toBeDefined();
        expect(typeof response.body.id).toBe('number');
    })

    test('Deve retornar 400 quando faltam campos obrigatórios', async () => {
        const cookie = await loginAndGetToken();

        const response = await request(app)
            .post('/characters')
            .set('Cookie', cookie)
            .send({ name: 'Sem raça e classe'});

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('Nome, raça e classe são obrigatórios');
    })

    test('Deve retornar 401 sem autenticação', async () => {
        const response = await request(app)
            .post('/characters')
            .send({
                name: 'Aragorn',
                race: 'Humano',
                classId: 1,
            })

        expect(response.status).toBe(401);
    })
})

describe('GET /characters', () => {
    test('Deve listar apenas personagens do usuário logado', async () => {
        const cookie = await loginAndGetToken();
        const rpgClass = await createTestClass();

        // Criar um personagem para outro usuário
        const otherUser = await createTestUser({
            email: 'user2@test.com', verified: true
        })
        await prisma.character.create({
            data: {
                name: 'Personagem do Outro',
                race: 'Elfo',
                classId: rpgClass.id,
                userId: otherUser.id
            }
        })

        // Criar um personagem para o usuário logado
        await request(app)
            .post('/characters')
            .set('Cookie', cookie)
            .send({
                name: 'Meu personagem', race: 'Humano', classId: rpgClass.id
            });
            
        const response = await request(app)
            .get('/characters')
            .set('Cookie', cookie);

        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(1);
        expect(response.body.data[0].name).toBe('Meu personagem');
    })

    test('Deve retornar paginação correta', async () => {
        const cookie = await loginAndGetToken();
        const rpgClass = await createTestClass();

        const user = await prisma.user.findFirst({
            where: { email: 'char@test.com' }
        })

        await prisma.character.createMany({
            data: [
                { name: 'P1', race: 'Humano', classId: rpgClass.id, userId: user.id },
                { name: 'P2', race: 'Elfo',   classId: rpgClass.id, userId: user.id },
                { name: 'P3', race: 'Anão',   classId: rpgClass.id, userId: user.id },
            ]
        })

        const response = await request(app)
            .get('/characters?page=2&limit=2')
            .set('Cookie', cookie);
        
        expect(response.status).toBe(200);
        expect(response.body.data).toHaveLength(1);
        expect(response.body.pagination.total).toBe(3);
        expect(response.body.pagination.totalPages).toBe(2);
    })
})

describe('GET /characters/:id', () => {
    test('Deve retornar personagem do usuário logado', async () => {
        const cookie = await loginAndGetToken();
        const rpgClass = await createTestClass();

        const createRes = await request(app)
            .post('/characters')
            .set('Cookie', cookie)
            .send({
                name: 'Legolas', race: 'Elfo', classId: rpgClass.id
            });

        const response = await request(app)
            .get(`/characters/${createRes.body.id}`)
            .set('Cookie', cookie);

        expect(response.status).toBe(200);
        expect(response.body.name).toBe('Legolas');
        expect(response.body.attributes).toBeDefined()
        expect(response.body.status).toBeDefined()
    })

    test('Não deve retornar personagem de outro usuário', async () => {
        const rpgClass = await createTestClass();

        const cookie1 = await loginAndGetToken('user1@test.com');
        const createRes = await request(app)
            .post('/characters')
            .set('Cookie', cookie1)
            .send({
                name: 'Personagem privado', race: 'Humano', classId: rpgClass.id
            });
        
        const cookie2 = await loginAndGetToken('user2@test.com');
        const response = await request(app)
            .get(`/characters/${createRes.body.id}`)
            .set('Cookie', cookie2);

        expect(response.status).toBe(404);
    })
})

describe('DELETE /characters/:id', () => {
    test('Deve deletar personagem do usuário logado', async () => {
        const cookie = await loginAndGetToken();
        const rpgClass = await createTestClass();

        const createRes = await request(app)
            .post('/characters')
            .set('Cookie', cookie)
            .send({ name: 'A Deletar', race: 'Humano', classId: rpgClass.id });

        const deleteRes = await request(app)
            .delete(`/characters/${createRes.body.id}`)
            .set('Cookie', cookie);

        expect(deleteRes.status).toBe(200);

        const character = await prisma.character.findUnique({
            where: { id: createRes.body.id }
        });
        expect(character).toBeNull();
    })

    test('Não deve deletar personagem de outro usuário', async () => {
        const rpgClass = await createTestClass();

        const cookie1 = await loginAndGetToken('user1@test.com');
        const createRes = await request(app)
            .post('/characters')
            .set('Cookie', cookie1)
            .send({ name: 'Protegido', race: 'Humano', classId: rpgClass.id });

        const cookie2 = await loginAndGetToken('user2@test.com');
        const deleteRes = await request(app)
            .delete(`/characters/${createRes.body.id}`)
            .set('Cookie', cookie2);

        expect(deleteRes.status).toBe(404);

        const character = await prisma.character.findUnique({
            where: { id: createRes.body.id }
        });
        expect(character).not.toBeNull();
    })
})

describe('Habilidades do personagem (/characters/:id/skills)', () => {
    // Cria um usuário com um personagem e uma habilidade; devolve o cookie e os ids.
    async function setupOwnerWithSkill(email) {
        const cookie = await loginAndGetToken(email);
        const rpgClass = await createTestClass();

        const createRes = await request(app)
            .post('/characters')
            .set('Cookie', cookie)
            .send({ name: `Herói ${email}`, race: 'Humano', classId: rpgClass.id });

        const characterId = createRes.body.id;

        const skillRes = await request(app)
            .post(`/characters/${characterId}/skills`)
            .set('Cookie', cookie)
            .send({ name: 'Golpe', description: 'Um golpe forte', sparkCost: 2 });

        return { cookie, characterId, skillId: skillRes.body.id };
    }

    test('Dono consegue editar e remover a própria habilidade', async () => {
        const { cookie, characterId, skillId } = await setupOwnerWithSkill('dono@test.com');

        const updateRes = await request(app)
            .put(`/characters/${characterId}/skills/${skillId}`)
            .set('Cookie', cookie)
            .send({ name: 'Golpe Fantasma', description: 'Atravessa armaduras' });

        expect(updateRes.status).toBe(200);
        expect(updateRes.body.name).toBe('Golpe Fantasma');

        const deleteRes = await request(app)
            .delete(`/characters/${characterId}/skills/${skillId}`)
            .set('Cookie', cookie);

        expect(deleteRes.status).toBe(200);
        expect(await prisma.characterSkill.findUnique({ where: { id: skillId } })).toBeNull();
    })

    test('Não permite editar habilidade de outro usuário usando o próprio personagem (IDOR)', async () => {
        const victim = await setupOwnerWithSkill('vitima@test.com');
        const attacker = await setupOwnerWithSkill('atacante@test.com');

        // O atacante usa o SEU personagem na URL, mas o skillId da vítima
        const res = await request(app)
            .put(`/characters/${attacker.characterId}/skills/${victim.skillId}`)
            .set('Cookie', attacker.cookie)
            .send({ name: 'Hackeado', description: 'Hackeado' });

        expect(res.status).toBe(404);

        const skill = await prisma.characterSkill.findUnique({ where: { id: victim.skillId } });
        expect(skill.name).toBe('Golpe');
    })

    test('Não permite remover habilidade de outro usuário usando o próprio personagem (IDOR)', async () => {
        const victim = await setupOwnerWithSkill('vitima@test.com');
        const attacker = await setupOwnerWithSkill('atacante@test.com');

        const res = await request(app)
            .delete(`/characters/${attacker.characterId}/skills/${victim.skillId}`)
            .set('Cookie', attacker.cookie);

        expect(res.status).toBe(404);
        expect(await prisma.characterSkill.findUnique({ where: { id: victim.skillId } })).not.toBeNull();
    })

    test('Retorna 400 para ids inválidos', async () => {
        const { cookie, characterId } = await setupOwnerWithSkill('dono@test.com');

        const badSkill = await request(app)
            .delete(`/characters/${characterId}/skills/abc`)
            .set('Cookie', cookie);
        expect(badSkill.status).toBe(400);

        const badCharacter = await request(app)
            .delete('/characters/abc/skills/1')
            .set('Cookie', cookie);
        expect(badCharacter.status).toBe(400);
    })
})
