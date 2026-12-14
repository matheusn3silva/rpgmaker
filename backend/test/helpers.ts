import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import type { User } from '@prisma/client'
import * as bcrypt from 'bcrypt'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { AppModule } from '../src/app.module'
import { setupApp } from '../src/app.setup'
import { PrismaService } from '../src/prisma/prisma.service'

export const TEST_PASSWORD = 'senha123'

process.env.NODE_ENV = 'test'
// Fotos dos testes vão para uma pasta temporária (sem Supabase, o storage usa o disco)
process.env.UPLOAD_DIR ??= join(tmpdir(), 'rpgmaker-e2e-uploads')

/** Sobe o app Nest completo (mesma configuração do main.ts). */
export async function createTestApp(): Promise<{ app: INestApplication; prisma: PrismaService }> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
  const app = setupApp(moduleRef.createNestApplication())
  await app.init()
  return { app, prisma: app.get(PrismaService) }
}

/** Limpa as tabelas de usuário/personagem/mesa (classes e perícias ficam). */
export async function clearDatabase(prisma: PrismaService): Promise<void> {
  await prisma.gameTable.deleteMany() // membros saem em cascata
  await prisma.characterSkill.deleteMany()
  await prisma.characterProficiency.deleteMany()
  await prisma.characterStatus.deleteMany()
  await prisma.characterAttributes.deleteMany()
  await prisma.character.deleteMany()
  // NPCs antes dos usuários: o sistema deles não pode sair antes (onDelete: Restrict)
  await prisma.npc.deleteMany()
  await prisma.user.deleteMany()
}

let sequence = 0

export async function createTestUser(prisma: PrismaService, overrides: Partial<User> = {}): Promise<User> {
  sequence += 1
  return prisma.user.create({
    data: {
      name: 'Test User',
      email: `test_${Date.now()}_${sequence}@test.com`,
      password: await bcrypt.hash(TEST_PASSWORD, 4),
      verified: true,
      ...overrides,
    },
  })
}

/** Cria (se preciso) um usuário verificado e devolve o cookie de sessão. */
export async function loginAs(app: INestApplication, prisma: PrismaService, email: string): Promise<string[]> {
  const exists = await prisma.user.findUnique({ where: { email } })
  if (!exists) await createTestUser(prisma, { email })

  const res = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ email, password: TEST_PASSWORD })
    .expect(200)

  return res.headers['set-cookie'] as unknown as string[]
}

/** Id do sistema oficial (criado pela migration de Sistemas de RPG; o clearDatabase não apaga). */
export async function officialSystemId(prisma: PrismaService): Promise<number> {
  return (await prisma.rpgSystem.findUniqueOrThrow({ where: { key: 'RPGMAKER' }, select: { id: true } })).id
}

const SPARK_ATTRIBUTE = { ASHEN: 'constitution', SHARD: 'dexterity', LUMEN: 'intelligence' } as const

/** Garante uma classe oficial por arquétipo (upsert — `archetype` é único), do sistema RPG Maker. */
export async function ensureClass(prisma: PrismaService, archetype: 'ASHEN' | 'SHARD' | 'LUMEN' = 'ASHEN') {
  const name = archetype.charAt(0) + archetype.slice(1).toLowerCase()
  return prisma.rPGClass.upsert({
    where: { archetype },
    update: {},
    create: {
      name,
      description: 'Classe de teste',
      archetype,
      sparkAttribute: SPARK_ATTRIBUTE[archetype],
      systemId: await officialSystemId(prisma),
    },
  })
}

export async function ensureProficiency(prisma: PrismaService, name = 'Investigação') {
  return prisma.proficiency.upsert({
    where: { name },
    update: {},
    create: { name, category: 'INVESTIGACAO' },
  })
}
