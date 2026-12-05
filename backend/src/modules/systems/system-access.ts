import { BadRequestException } from '@nestjs/common'
import type { PrismaService } from '../../prisma/prisma.service'
import { OFFICIAL_SYSTEM_KEY, SystemPolicy } from './domain/system-policy'

export const UNUSABLE_SYSTEM = 'Escolha um sistema de RPG que você possa usar'

/**
 * Sistema que o usuário pode pôr numa mesa ou numa ficha: sem id, o oficial;
 * com id, o oficial, um público ou um seu (senão, 400). Para fichas (`forSheet`),
 * vale também o sistema de uma mesa onde ele joga.
 */
export async function usableSystemId(
  prisma: PrismaService,
  userId: number,
  systemId?: number,
  { forSheet = false } = {},
): Promise<number> {
  if (systemId === undefined) {
    const official = await prisma.rpgSystem.findUnique({ where: { key: OFFICIAL_SYSTEM_KEY }, select: { id: true } })
    if (!official) throw new Error('Sistema oficial ausente: rode as migrations')
    return official.id
  }
  const system = await prisma.rpgSystem.findUnique({ where: { id: systemId } })
  if (!system) throw new BadRequestException(UNUSABLE_SYSTEM)
  if (SystemPolicy.canUse(system, userId)) return system.id
  const usedInMyTable = forSheet && (await prisma.gameTable.count({ where: { systemId, members: { some: { userId } } } })) > 0
  if (!SystemPolicy.canUseForSheet(system, userId, usedInMyTable)) throw new BadRequestException(UNUSABLE_SYSTEM)
  return system.id
}
