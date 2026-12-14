/**
 * Dados de demonstração para o AMBIENTE DE TESTE (nunca rodar em produção).
 * Só executa com SEED_DEMO=true (ver docker-compose.override.yml).
 *
 * Cria um usuário já verificado e três personagens (um de cada arquétipo),
 * para validar telas sem precisar cadastrar tudo à mão. Idempotente: se o
 * usuário já tiver personagens, não cria de novo.
 */
const bcrypt = require('bcrypt')

const DEMO_EMAIL = 'teste@rpgmaker.local'
const DEMO_PASSWORD = 'teste123'

const PRIMARY_ATTRIBUTE = { ASHEN: 'constitution', SHARD: 'dexterity', LUMEN: 'intelligence' }

const CHARACTERS = [
  {
    archetype: 'ASHEN',
    name: 'Brann Cinzaforte',
    race: 'Humano',
    level: 2,
    age: 34,
    occupation: 'Ex-bombeiro',
    personality: 'Teimoso, protetor',
    coins: 120,
    height: 1.88,
    weight: 97,
    attributes: { strength: 16, dexterity: 11, constitution: 15, intelligence: 9, education: 10, presence: 12, size: 16, power: 13 },
    status: { initiative: 1 },
    proficiencies: { 'Lutar (Briga)': 14, 'Atletismo': 12, 'Fortitude': 13, 'Intimidação': 10 },
    skill: {
      name: 'Golpe de Brasa',
      description: 'Um soco envolto em cinzas incandescentes que causa 1d8 de dano extra.',
      sparkCost: 2,
      emberCost: 1,
      upgradeDescription: 'O alvo também fica em chamas até o fim do próximo turno.',
    },
    history: '# Origem\nBrann combatia incêndios até o dia em que o fogo **respondeu**.\n\n## Motivação\n- Encontrar a origem das chamas negras\n- Proteger o que restou do seu bairro',
  },
  {
    archetype: 'SHARD',
    name: 'Iris Vex',
    race: 'Meio-sombra',
    level: 1,
    age: 22,
    occupation: 'Mensageira',
    personality: 'Rápida, desconfiada',
    coins: 45,
    height: 1.63,
    weight: 54,
    attributes: { strength: 9, dexterity: 17, constitution: 11, intelligence: 12, education: 11, presence: 10, size: 12, power: 12 },
    status: { initiative: 3 },
    proficiencies: { 'Furtividade': 15, 'Esquivar': 14, 'Percepção (Visual)': 12, 'Dirigir / Cavalgar': 10 },
    skill: null,
    history: null,
  },
  {
    archetype: 'LUMEN',
    name: 'Ômega Lis',
    race: 'Humana',
    level: 0,
    age: 58,
    occupation: 'Bibliotecária',
    personality: 'Curiosa, paciente',
    coins: 300,
    height: 1.7,
    weight: 62,
    attributes: { strength: 8, dexterity: 10, constitution: 10, intelligence: 17, education: 16, presence: 11, size: 12, power: 12 },
    status: { initiative: 0 },
    proficiencies: { 'Ocultismo': 16, 'Usar Bibliotecas': 15, 'História': 13, 'Psicologia': 9 },
    skill: {
      name: 'Sussurro Astral',
      description: 'Ouve um eco do passado de um objeto tocado.',
      sparkCost: 3,
      emberCost: 0,
      upgradeDescription: null,
    },
    history: '> "Todo livro é uma porta. Alguns não deveriam ser abertos."\n\nÔmega guarda o último acervo intacto da cidade.',
  },
]

async function seedDemo(prisma) {
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {},
    create: {
      name: 'Jogador Teste',
      email: DEMO_EMAIL,
      password: await bcrypt.hash(DEMO_PASSWORD, 10),
      verified: true,
    },
  })

  const existing = await prisma.character.count({ where: { userId: user.id } })
  if (existing > 0) {
    console.log(`ℹ️  Demo: ${DEMO_EMAIL} já tem personagens, nada a criar`)
    return
  }

  const proficiencies = await prisma.proficiency.findMany()
  const profId = Object.fromEntries(proficiencies.map((p) => [p.name, p.id]))

  // Fichas do sistema oficial (criado na migration de Sistemas de RPG)
  const official = await prisma.rpgSystem.findUnique({ where: { key: 'RPGMAKER' } })

  for (const c of CHARACTERS) {
    const rpgClass = await prisma.rPGClass.findUnique({ where: { archetype: c.archetype } })
    // Mesmas regras de characters/domain/derived-stats.ts
    const a = c.attributes
    const calculated = {
      spark: Math.floor((a[PRIMARY_ATTRIBUTE[c.archetype]] + a.power) / 2),
      embers: Math.floor(a.power / 2),
      vitality: Math.floor((a.constitution + a.size) / 2),
      soul: a.power * 12,
      movement: a.strength > a.size && a.dexterity > a.size ? 9 : a.strength < a.size && a.dexterity < a.size ? 7 : 8,
    }

    await prisma.character.create({
      data: {
        userId: user.id,
        classId: rpgClass.id,
        systemId: official.id,
        name: c.name,
        race: c.race,
        level: c.level,
        age: c.age,
        occupation: c.occupation,
        personality: c.personality,
        coins: c.coins,
        height: c.height,
        weight: c.weight,
        history: c.history,
        attributes: { create: c.attributes },
        status: { create: { ...c.status, ...calculated } },
        proficiencies: {
          create: Object.entries(c.proficiencies)
            .filter(([name]) => profId[name])
            .map(([name, value]) => ({ proficiencyId: profId[name], value })),
        },
        ...(c.skill && { skills: { create: { ...c.skill, type: 'ATIVA_ACAO' } } }),
      },
    })
  }

  console.log(`✅ Demo: usuário ${DEMO_EMAIL} (senha ${DEMO_PASSWORD}) com ${CHARACTERS.length} personagens`)
}

module.exports = { seedDemo }
