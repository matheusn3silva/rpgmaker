import type { Prisma } from '@prisma/client'
import type { PrismaService } from '../../prisma/prisma.service'

/** Mestres das mesas onde o usuário joga: as classes deles valem nas fichas dele. */
export async function masterIdsOf(prisma: PrismaService, userId: number): Promise<number[]> {
  const rows = await prisma.tableMember.findMany({
    where: { role: 'MESTRE', userId: { not: userId }, table: { members: { some: { userId } } } },
    select: { userId: true },
    distinct: ['userId'],
  })
  return rows.map((r) => r.userId)
}

/** Classes que o usuário pode usar: as oficiais, as públicas, as suas e as dos Mestres das mesas onde joga. */
export function usableClassWhere(userId: number, masterIds: readonly number[]): Prisma.RPGClassWhereInput {
  return { OR: [{ ownerId: null }, { isPublic: true }, { ownerId: { in: [userId, ...masterIds] } }] }
}
