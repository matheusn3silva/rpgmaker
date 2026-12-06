import { BadRequestException } from '@nestjs/common'
import type { PrismaService } from '../../prisma/prisma.service'
import { WorldPolicy } from './domain/world-policy'

/**
 * Mundo que uma mesa ou uma criatura pode receber (`undefined` = não mexe): nenhum, o que
 * ela já tem ou um mundo de quem pede (senão, 400).
 */
export async function ownedWorldId(
  prisma: PrismaService,
  userId: number,
  worldId: number | null | undefined,
  currentWorldId: number | null = null,
): Promise<number | null | undefined> {
  if (worldId === undefined) return undefined
  const world = worldId === null || worldId === currentWorldId ? null : await prisma.world.findUnique({ where: { id: worldId }, select: { ownerId: true } })
  const error = WorldPolicy.ownedWorldError(world, userId, currentWorldId, worldId)
  if (error) throw new BadRequestException(error)
  return worldId
}

/**
 * Mundo que uma ficha pode receber (`undefined` = não mexe): nenhum, o que ela já tem,
 * um seu ou o de uma mesa onde a pessoa joga (senão, 400).
 */
export async function sheetWorldId(
  prisma: PrismaService,
  userId: number,
  worldId: number | null | undefined,
  currentWorldId: number | null = null,
): Promise<number | null | undefined> {
  if (worldId === undefined || worldId === null || worldId === currentWorldId) return worldId
  const world = await prisma.world.findUnique({ where: { id: worldId }, select: { ownerId: true } })
  const plays = !!world && world.ownerId !== userId && (await prisma.gameTable.count({ where: { worldId, members: { some: { userId } } } })) > 0
  const error = WorldPolicy.sheetWorldError(world, userId, plays, currentWorldId, worldId)
  if (error) throw new BadRequestException(error)
  return worldId
}
