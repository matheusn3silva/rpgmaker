import { Prisma } from '@prisma/client'
import type { SkillTargeting } from './domain/skill-targeting'

/** Alvos da habilidade para gravar no Prisma: sem alvos vira o NULL do banco. */
export function targetingJson(targeting: SkillTargeting | null): Prisma.InputJsonValue | typeof Prisma.DbNull {
  return targeting ? (targeting as unknown as Prisma.InputJsonValue) : Prisma.DbNull
}
