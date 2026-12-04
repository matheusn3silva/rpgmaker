import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { toBoardToken } from './board.mapper'
import { MESSAGE_INCLUDE, toChatMessage } from './chat.mapper'
import { parseFormula, rollTerms } from './domain/dice'
import { proficiencyFormula } from './domain/roll-rules'
import type { CreateMacroDto, RollDto } from './dto/play-input.dto'
import { TableEvents } from './realtime/table-events'
import { TableAccess } from './table-access.service'

/** Mensagens por página do chat. */
export const MESSAGES_PAGE = 50

/**
 * O "jogo" na mesa: chat, rolagens (sempre calculadas aqui) e a ficha dos
 * personagens das peças (status, perícias, habilidades, rolagens prontas e inventário).
 */
@Injectable()
export class TablePlayService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: TableAccess,
    private readonly events: TableEvents,
  ) {}

  // ── Chat ──────────────────────────────────────────────────

  /** Últimas mensagens (em ordem de envio). `before` = página anterior. */
  async listMessages(userId: number, tableId: number, before?: number) {
    await this.access.membership(userId, tableId)
    const rows = await this.prisma.tableMessage.findMany({
      where: { tableId, ...(before ? { id: { lt: before } } : {}) },
      orderBy: { id: 'desc' },
      take: MESSAGES_PAGE,
      include: MESSAGE_INCLUDE,
    })
    return rows.reverse().map(toChatMessage)
  }

  /** Mensagem de texto; com `tokenId`, em nome do personagem/criatura da peça. */
  async sendMessage(userId: number, tableId: number, text: string, tokenId?: number) {
    await this.access.membership(userId, tableId)
    const characterName = tokenId ? toBoardToken(await this.access.controllableToken(userId, tableId, tokenId)).name : null
    return this.publish(tableId, { tableId, authorId: userId, text, characterName })
  }

  /** Rola no servidor e publica no chat. */
  async roll(userId: number, tableId: number, dto: RollDto) {
    await this.access.membership(userId, tableId)
    let formula = dto.formula ?? ''
    let label = dto.label || null
    let characterName: string | null = null

    if (dto.tokenId !== undefined) {
      const token = await this.access.controllableToken(userId, tableId, dto.tokenId)
      characterName = toBoardToken(token).name
      if (dto.proficiencyId !== undefined || dto.macroId !== undefined) {
        if (!token.characterId) throw new BadRequestException('Criaturas não têm ficha: use uma rolagem livre')
        if (dto.proficiencyId !== undefined) {
          const proficiency = await this.prisma.proficiency.findUnique({ where: { id: dto.proficiencyId } })
          if (!proficiency) throw new NotFoundException('Perícia não encontrada')
          const own = await this.prisma.characterProficiency.findUnique({
            where: { characterId_proficiencyId: { characterId: token.characterId, proficiencyId: proficiency.id } },
          })
          formula = proficiencyFormula(own?.value ?? 0, dto.sides!)
          label = proficiency.name
        } else {
          const macro = await this.prisma.characterMacro.findFirst({ where: { id: dto.macroId, characterId: token.characterId } })
          if (!macro) throw new NotFoundException('Rolagem pronta não encontrada')
          formula = macro.formula
          label = macro.name
        }
      }
    }

    const parsed = parseFormula(formula)
    if (!parsed.ok) throw new BadRequestException(parsed.error)
    const result = rollTerms(parsed.formula, parsed.terms)
    return this.publish(tableId, {
      tableId,
      authorId: userId,
      characterName,
      text: label ?? parsed.formula,
      roll: result as unknown as Prisma.InputJsonValue,
    })
  }

  private async publish(tableId: number, data: Prisma.TableMessageUncheckedCreateInput) {
    const row = await this.prisma.tableMessage.create({ data, include: MESSAGE_INCLUDE })
    const message = toChatMessage(row)
    this.events.chatMessage(tableId, message)
    return message
  }

  // ── Ficha na mesa ─────────────────────────────────────────

  /** Ficha do personagem da peça (dono ou Mestre). */
  async sheet(userId: number, tableId: number, tokenId: number) {
    const token = await this.access.controllableCharacterToken(userId, tableId, tokenId)
    const character = await this.prisma.character.findUniqueOrThrow({
      where: { id: token.characterId },
      include: {
        attributes: true,
        status: true,
        class: { include: { skills: { orderBy: { id: 'asc' } } } },
        skills: { orderBy: { id: 'asc' } },
        proficiencies: { include: { proficiency: true }, orderBy: { proficiency: { name: 'asc' } } },
        macros: { orderBy: { id: 'asc' } },
      },
    })
    const { id: _attrId, characterId: _a, ...attributes } = character.attributes ?? { id: 0, characterId: 0 }
    return {
      tokenId: token.id,
      characterId: character.id,
      name: character.name,
      level: character.level,
      photoUrl: character.photoUrl,
      className: character.class.name,
      archetype: character.class.archetype,
      attributes: character.attributes ? attributes : null,
      status: character.status
        ? {
            embers: character.status.embers,
            soul: character.status.soul,
            initiative: character.status.initiative,
            movement: character.status.movement,
          }
        : null,
      proficiencies: character.proficiencies.map((p) => ({
        id: p.proficiency.id,
        name: p.proficiency.name,
        category: p.proficiency.category,
        value: p.value,
      })),
      skills: [
        ...character.class.skills.map((s) => ({ ...pickSkill(s), origin: 'class' as const })),
        ...character.skills.map((s) => ({ ...pickSkill(s), origin: 'character' as const })),
      ],
      macros: character.macros.map((m) => ({ id: m.id, name: m.name, formula: m.formula })),
      inventory: character.inventory ?? '',
    }
  }

  async updateInventory(userId: number, tableId: number, tokenId: number, inventory: string) {
    const token = await this.access.controllableCharacterToken(userId, tableId, tokenId)
    await this.prisma.character.update({ where: { id: token.characterId }, data: { inventory: inventory || null } })
    this.events.sheetChanged(tableId, token.characterId, userId)
    return { inventory }
  }

  async addMacro(userId: number, tableId: number, tokenId: number, dto: CreateMacroDto) {
    const token = await this.access.controllableCharacterToken(userId, tableId, tokenId)
    const parsed = parseFormula(dto.formula)
    if (!parsed.ok) throw new BadRequestException(parsed.error)
    const count = await this.prisma.characterMacro.count({ where: { characterId: token.characterId } })
    if (count >= 30) throw new BadRequestException('Cada personagem pode ter até 30 rolagens prontas')
    const macro = await this.prisma.characterMacro.create({
      data: { characterId: token.characterId, name: dto.name, formula: parsed.formula },
    })
    this.events.sheetChanged(tableId, token.characterId, userId)
    return { id: macro.id, name: macro.name, formula: macro.formula }
  }

  async removeMacro(userId: number, tableId: number, tokenId: number, macroId: number) {
    const token = await this.access.controllableCharacterToken(userId, tableId, tokenId)
    const { count } = await this.prisma.characterMacro.deleteMany({ where: { id: macroId, characterId: token.characterId } })
    if (!count) throw new NotFoundException('Rolagem pronta não encontrada')
    this.events.sheetChanged(tableId, token.characterId, userId)
  }
}

function pickSkill(s: { id: number; name: string; type: string; description: string; sparkCost: number; upgradeDescription: string | null; emberCost: number }) {
  return {
    id: s.id,
    name: s.name,
    type: s.type,
    description: s.description,
    sparkCost: s.sparkCost,
    upgradeDescription: s.upgradeDescription,
    emberCost: s.emberCost,
  }
}
