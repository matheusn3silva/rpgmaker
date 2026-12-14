import { BadRequestException } from '@nestjs/common'
import type { PrismaService } from '../../prisma/prisma.service'
import type { Prisma } from '@prisma/client'
import { OFFICIAL_SYSTEM_KEY, SystemPolicy } from './domain/system-policy'
import { normalizeSheetValues, readSheetFields } from './domain/sheet-template'
import { listRollsError } from './domain/sheet-formula'
import { hasPart, readBaseParts } from './domain/base-parts'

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

/**
 * Valores da ficha própria do sistema, conferidos contra os campos dele (400 se algum estiver
 * errado). `npc`: a ficha de NPC do sistema (`npcFields`) em vez da de personagem.
 */
export async function systemSheetData(
  prisma: PrismaService,
  systemId: number,
  input: Record<string, unknown>,
  { npc = false } = {},
): Promise<Prisma.InputJsonValue> {
  const system = await prisma.rpgSystem.findUniqueOrThrow({
    where: { id: systemId },
    select: { sheetFields: true, npcFields: true, baseParts: true },
  })
  const fields = readSheetFields(npc ? system.npcFields : system.sheetFields)
  const result = normalizeSheetValues(fields, input)
  if (!result.ok) throw new BadRequestException(result.error)
  // Rolagens escritas nas Listas: {FOR}… da ficha base só na ficha de personagem com os Atributos
  const rollError = listRollsError(fields, result.value, { baseAttributes: !npc && hasPart(readBaseParts(system.baseParts), 'ATRIBUTOS') })
  if (rollError) throw new BadRequestException(rollError)
  return result.value as Prisma.InputJsonValue
}
