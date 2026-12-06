import { BadRequestException } from '@nestjs/common'
import type { PrismaService } from '../../prisma/prisma.service'
import { WorldPolicy } from './domain/world-policy'

/**
 * Mundo que a mesa pode receber (`undefined` = não mexe): nenhum, o que ela já tem
 * ou um mundo do Mestre (senão, 400). Usado ao criar e ao editar a mesa.
 */
export async function tableWorldId(
  prisma: PrismaService,
  userId: number,
  worldId: number | null | undefined,
  currentWorldId: number | null = null,
): Promise<number | null | undefined> {
  if (worldId === undefined) return undefined
  const world = worldId === null || worldId === currentWorldId ? null : await prisma.world.findUnique({ where: { id: worldId }, select: { ownerId: true } })
  const error = WorldPolicy.tableWorldError(world, userId, currentWorldId, worldId)
  if (error) throw new BadRequestException(error)
  return worldId
}
