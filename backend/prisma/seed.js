const { PrismaClient } = require('@prisma/client')
const { seedDemo } = require('./seed-demo')
const prisma = new PrismaClient()

/**
 * Arquétipos e habilidades oficiais do RPG Maker (PDFs Ashen, Shard e Lumen).
 * O seed roda a cada deploy e ATUALIZA estes textos e custos no banco: para mudar uma regra
 * oficial, mude aqui. São do sistema RPG Maker, sem dono; `sparkAttribute` é o atributo que entra
 * na Centelha com o POD (characters/domain/spark-calculator.ts).
 */
const CLASSES = [
  {
    archetype: 'ASHEN',
    name: 'Ashen',
    sparkAttribute: 'constitution',
    description:
      'A essência é corpo, resistência, sobrevivência. "Aqueles que canalizaram a dor e a perda para o corpo. ' +
      'Num mundo onde a luz se apagou, eles escolheram endurecer — transformando o sofrimento em força bruta, ' +
      'resistência e vontade inabalável. A Brasa que carregam não ilumina, ela queima por dentro, impulsionando ' +
      'cada golpe como o último resquício de algo que se recusa a morrer."',
    skills: [
      {
        name: 'Têmpera',
        type: 'PASSIVA',
        description: 'Absorve parte do impacto dos golpes recebidos. Reduz todo dano físico recebido em 2.',
        sparkCost: 0,
        emberCost: 0,
        upgradeDescription: 'Esta habilidade não pode ser aprimorada.',
      },
      {
        name: 'Instinto de Ferro',
        type: 'ATIVA_REACAO',
        description: 'O usuário fortalece o corpo para reduzir o dano do golpe em sua direção. Reduz o dano sofrido em 3.',
        sparkCost: 2,
        emberCost: 2,
        upgradeDescription: 'Reduz o dano sofrido em 5. Realiza um ataque padrão de resposta.',
      },
    ],
  },
  {
    archetype: 'SHARD',
    name: 'Shard',
    sparkAttribute: 'dexterity',
    description:
      'A essência é velocidade, instinto, precisão. "Aqueles que transformaram a perda em movimento. Num mundo de ' +
      'trevas, aprenderam que a melhor defesa é nunca estar onde o golpe cai — rápidos demais para serem ' +
      'alcançados, precisos demais para errar. A Brasa que carregam não aquece, ela faísca no instante exato do ' +
      'golpe, no disparo certeiro, no passo que some antes de ser visto."',
    skills: [
      {
        name: 'Passo Ágil',
        type: 'PASSIVA',
        description:
          'O corpo do usuário é naturalmente mais veloz, movendo-se além do limite comum. Move-se 2 metros a mais que o normal por turno.',
        sparkCost: 0,
        emberCost: 0,
        upgradeDescription: 'Esta habilidade não pode ser aprimorada.',
      },
      {
        name: 'Reflexo das Sombras',
        type: 'ATIVA_REACAO',
        description:
          'O usuário envolve seu corpo com sombras para reagir aos golpes em sua direção. Reduz o dano sofrido em 2. Move-se 2 metros de distância.',
        sparkCost: 2,
        emberCost: 2,
        upgradeDescription: 'Reduz o dano sofrido em 3. Move-se 3 metros de distância.',
      },
    ],
  },
  {
    archetype: 'LUMEN',
    name: 'Lumen',
    sparkAttribute: 'intelligence',
    description:
      'A essência é percepção, manipulação da Brasa, sobrenatural. "Aqueles que aprenderam a enxergar o que o mundo ' +
      'não pode mais ver. Num mundo de trevas absolutas, o Lumen volta seus olhos para dentro — para a Brasa que ' +
      'ainda pulsa na alma de cada ser vivo. Estudiosos, hereges ou iluminados, são capazes de moldar, projetar e ' +
      'manipular essa última centelha de existência, seja para curar, destruir ou dobrar a realidade ao redor."',
    skills: [
      {
        name: 'Chama Interior',
        type: 'PASSIVA',
        description:
          'O usuário tem uma compreensão básica da Brasa que pulsa em si, capaz de senti-la e direcioná-la de forma ' +
          'rudimentar. Ataques básicos podem ser imbuídos de Brasa causando +3 de dano adicional. Cria um ataque ' +
          'básico focado em um elemento natural sem custo (Fogo, água, ar e terra). Dano 1d8. Recebe 2 de Centelha ' +
          'a mais na recuperação.',
        sparkCost: 0,
        emberCost: 0,
        upgradeDescription: 'Esta habilidade não pode ser aprimorada.',
      },
      {
        name: 'Expulsão',
        type: 'ATIVA_REACAO',
        description: 'O usuário libera uma forte onda de energia que limita o ataque em sua direção. Reduz o dano sofrido em 2.',
        sparkCost: 2,
        emberCost: 2,
        upgradeDescription:
          'Reduz o dano sofrido em 3. Com a energia o usuário também cria um escudo em seu corpo que reduz o dano em 2 no próximo turno.',
      },
    ],
  },
]

async function main() {
  // ── 3 Arquétipos e as 6 habilidades fixas ────────────
  // O sistema RPG Maker é criado pela migration de Sistemas de RPG
  const official = await prisma.rpgSystem.findUniqueOrThrow({ where: { key: 'RPGMAKER' }, select: { id: true } })
  for (const { skills, ...fields } of CLASSES) {
    const data = { ...fields, systemId: official.id, ownerId: null }
    const rpgClass = await prisma.rPGClass.upsert({
      where: { archetype: data.archetype },
      update: data,
      create: data,
    })
    for (const skill of skills) {
      await prisma.skill.upsert({
        where: { classId_name: { classId: rpgClass.id, name: skill.name } },
        update: skill,
        create: { ...skill, classId: rpgClass.id },
      })
    }
  }

  // ── 31 Proficiências ──────────────────────────────────
  const proficiencies = [
    { name: 'Lutar (Briga)',          category: 'COMBATE' },
    { name: 'Técnicas de Combate',    category: 'COMBATE' },
    { name: 'Armas de Fogo',          category: 'COMBATE' },
    { name: 'Arremessar',             category: 'COMBATE' },
    { name: 'Acrobacia',              category: 'COMBATE' },
    { name: 'Esquivar',               category: 'COMBATE' },
    { name: 'Furtividade',            category: 'COMBATE' },
    { name: 'Arcanismo',              category: 'SOBRENATURAL' },
    { name: 'Ocultismo',              category: 'SOBRENATURAL' },
    { name: 'Investigação',           category: 'INVESTIGACAO' },
    { name: 'Percepção (Visual)',      category: 'INVESTIGACAO' },
    { name: 'Escutar',                category: 'INVESTIGACAO' },
    { name: 'Intuição',               category: 'INVESTIGACAO' },
    { name: 'Usar Bibliotecas',       category: 'INVESTIGACAO' },
    { name: 'Charme',                 category: 'SOCIAL' },
    { name: 'Intimidação',            category: 'SOCIAL' },
    { name: 'Lábia/Persuasão',        category: 'SOCIAL' },
    { name: 'Psicologia',             category: 'SOCIAL' },
    { name: 'Conhecimento',           category: 'PRATICA' },
    { name: 'História',               category: 'PRATICA' },
    { name: 'Atualidades',            category: 'PRATICA' },
    { name: 'Atletismo',              category: 'PRATICA' },
    { name: 'Fortitude',              category: 'PRATICA' },
    { name: 'Sobrevivência',          category: 'PRATICA' },
    { name: 'Medicina',               category: 'PRATICA' },
    { name: 'Primeiros Socorros',     category: 'PRATICA' },
    { name: 'Herbalismo',             category: 'PRATICA' },
    { name: 'Dirigir / Cavalgar',     category: 'PRATICA' },
    { name: 'Prestidigitação',        category: 'PRATICA' },
    { name: 'Vínculo Animal/Astral',  category: 'ESPECIAL' },
    { name: 'Lidar com Animais',      category: 'ESPECIAL' },
  ]

  for (const p of proficiencies) {
    await prisma.proficiency.upsert({
      where: { name: p.name },
      update: { category: p.category },
      create: p,
    })
  }

  console.log('✅ Seed concluído: 3 arquétipos, 6 habilidades fixas, 31 proficiências')

  // Dados de demonstração: só no ambiente de teste (SEED_DEMO=true)
  if (process.env.SEED_DEMO === 'true') await seedDemo(prisma)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())