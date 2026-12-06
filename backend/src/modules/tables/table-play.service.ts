import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE, toBoardToken } from './board.mapper'
import { MESSAGE_INCLUDE, toChatMessage } from './chat.mapper'
import { parseFormula, parseRepeatFormula, rollRepeated, rollTerms } from './domain/dice'
import { evaluateTest, testFormula, testThresholds, type TestMode, type TestRule } from '../systems/domain/test-rules'
import { ATTRIBUTE_LABELS, type AttributeKey } from '../characters/domain/attributes'
import { damageBonus } from '../characters/domain/derived-stats'
import { damageApplies, skillTestAttribute, skillUseError, skillUseFormula } from './domain/skill-use'
import type { CreateMacroDto, RollDto } from './dto/play-input.dto'
import { TableEvents } from './realtime/table-events'
import { TableAccess } from './table-access.service'
import { npcOf } from '../characters/domain/npc-sheet'
import { isRollable, numericValue, readResource, readSheetFields, readSheetValues } from '../systems/domain/sheet-template'
import { readEffects, testEffectNames, testModeWithEffects } from './domain/token-effects'
import { DEAD_TOKEN } from './domain/token-death'

/** Teste de perícia/atributo pedido. `effects` = efeitos da peça que mexem na vantagem/desvantagem. */
type TestRequest = { kind: 'PERICIA' | 'ATRIBUTO'; name: string; value: number; mode: TestMode; effects?: string[] }

/** Tipo de teste com os efeitos da peça (vantagem e desvantagem se anulam) e os nomes deles. */
function modeFor(token: { effects: Prisma.JsonValue }, requested: TestMode = 'NORMAL'): Pick<TestRequest, 'mode' | 'effects'> {
  const effects = readEffects(token.effects)
  const names = testEffectNames(effects)
  return { mode: testModeWithEffects(requested, effects), ...(names.length ? { effects: names } : {}) }
}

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
    if (dto.skillId !== undefined) return this.useSkill(userId, tableId, dto)
    let formula = dto.formula ?? ''
    let label = dto.label || null
    let characterName: string | null = null
    /** Teste de perícia/atributo: o resultado sai da tabela do sistema. */
    let test: TestRequest | null = null

    if (dto.tokenId !== undefined) {
      const token = await this.access.controllableToken(userId, tableId, dto.tokenId)
      characterName = toBoardToken(token).name
      if (dto.proficiencyId !== undefined || dto.attribute !== undefined || dto.sheetField !== undefined || dto.macroId !== undefined) {
        if (!token.characterId) throw new BadRequestException('Criaturas não têm ficha: use uma rolagem livre')
        if (token.dead) throw new BadRequestException(DEAD_TOKEN)
        const mode = modeFor(token, dto.mode)
        if (dto.proficiencyId !== undefined) {
          const proficiency = await this.prisma.proficiency.findUnique({ where: { id: dto.proficiencyId } })
          if (!proficiency) throw new NotFoundException('Perícia não encontrada')
          const own = await this.prisma.characterProficiency.findUnique({
            where: { characterId_proficiencyId: { characterId: token.characterId, proficiencyId: proficiency.id } },
          })
          test = { kind: 'PERICIA', name: proficiency.name, value: own?.value ?? 0, ...mode }
        } else if (dto.attribute !== undefined) {
          const attributes = await this.prisma.characterAttributes.findUnique({ where: { characterId: token.characterId } })
          const key: AttributeKey = dto.attribute
          test = { kind: 'ATRIBUTO', name: ATTRIBUTE_LABELS[key], value: attributes?.[key] ?? 0, ...mode }
        } else if (dto.sheetField !== undefined) {
          const { fields, values } = await this.systemSheet(token.characterId)
          const field = fields.find((f) => f.id === dto.sheetField)
          if (!field || !isRollable(field.type)) throw new NotFoundException('Campo da ficha não encontrado')
          test = { kind: field.type === 'PERICIA' ? 'PERICIA' : 'ATRIBUTO', name: field.label, value: numericValue(values, field.id), ...mode }
        } else {
          const macro = await this.prisma.characterMacro.findFirst({ where: { id: dto.macroId, characterId: token.characterId } })
          if (!macro) throw new NotFoundException('Rolagem pronta não encontrada')
          formula = macro.formula
          label = macro.name
        }
      }
    }

    let rule: TestRule | null = null
    if (test) {
      const table = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { system: { select: { testRule: true } } } })
      rule = table.system.testRule as TestRule
      formula = testFormula(rule, test.mode, test.value)
      label = test.name
    }

    // `3#1d20+3`: a mesma rolagem 3 vezes, numa mensagem só (testes nunca repetem)
    const parsed = parseRepeatFormula(formula)
    if (!parsed.ok) throw new BadRequestException(parsed.error)
    const result = rollRepeated(parsed)
    const roll = test && rule ? { ...result, test: testResult(rule, test, result) } : result
    return this.publish(tableId, {
      tableId,
      authorId: userId,
      characterName,
      text: label ?? parsed.formula,
      roll: roll as unknown as Prisma.InputJsonValue,
    })
  }

  /**
   * Usar habilidade (`domain/skill-use.ts`): gasta a Centelha da peça,
   * testa o atributo do arquétipo pela regra do sistema e, se der certo, rola o dano escrito
   * na descrição. Tudo numa mensagem só no chat.
   */
  private async useSkill(userId: number, tableId: number, dto: RollDto) {
    if (dto.tokenId === undefined) throw new BadRequestException('Escolha o personagem que usa a habilidade')
    const token = await this.access.controllableCharacterToken(userId, tableId, dto.tokenId)
    if (token.dead) throw new BadRequestException(DEAD_TOKEN)
    const character = await this.prisma.character.findUniqueOrThrow({
      where: { id: token.characterId },
      select: { classId: true, class: { select: { archetype: true } }, attributes: true },
    })
    const skill =
      dto.skillOrigin === 'class'
        ? await this.prisma.skill.findFirst({ where: { id: dto.skillId, classId: character.classId } })
        : await this.prisma.characterSkill.findFirst({ where: { id: dto.skillId, characterId: token.characterId } })
    if (!skill) throw new NotFoundException('Habilidade não encontrada')

    const board = toBoardToken(token)
    const spark = board.spark ?? 0
    const embers = board.embers ?? 0
    const upgrade = dto.upgrade === true
    const problem = skillUseError(skill, spark, upgrade, embers)
    if (problem) throw new BadRequestException(problem)

    // A Centelha (e a Brasa, se aprimorada) é gasta mesmo se a habilidade falhar
    const emberCost = upgrade ? skill.emberCost : 0
    if (skill.sparkCost > 0 || emberCost > 0) {
      const updated = await this.prisma.tableToken.update({
        where: { id: token.id },
        data: { spark: spark - skill.sparkCost, ...(emberCost > 0 ? { embers: embers - emberCost } : {}) },
        include: TOKEN_INCLUDE,
      })
      this.events.tokenUpdated(tableId, toBoardToken(updated), userId, await this.access.audienceOf(tableId, updated.sceneId))
    }

    const table = await this.prisma.gameTable.findUniqueOrThrow({ where: { id: tableId }, select: { system: { select: { testRule: true } } } })
    const rule = table.system.testRule as TestRule
    const key = skillTestAttribute(character.class.archetype)
    const test: TestRequest = { kind: 'ATRIBUTO', name: ATTRIBUTE_LABELS[key], value: character.attributes?.[key] ?? 0, ...modeFor(token, dto.mode) }
    const parsed = parseFormula(testFormula(rule, test.mode, test.value))
    if (!parsed.ok) throw new BadRequestException(parsed.error)
    const result = rollTerms(parsed.formula, parsed.terms)
    const outcome = testResult(rule, test, result)

    const damageFormula = skillUseFormula(skill, upgrade)
    let damage: ReturnType<typeof rollTerms> | null = null
    if (damageFormula && damageApplies(outcome.outcome)) {
      const parsedDamage = parseFormula(damageFormula)
      if (parsedDamage.ok) damage = rollTerms(parsedDamage.formula, parsedDamage.terms)
    }

    const skillInfo = { name: skill.name, sparkCost: skill.sparkCost, damageFormula, ...(upgrade ? { upgraded: true, emberCost } : {}) }
    const roll = { ...result, test: outcome, skill: skillInfo, damage }
    return this.publish(tableId, {
      tableId,
      authorId: userId,
      characterName: board.name,
      text: `Usou ${skill.name}${upgrade ? ' (aprimorada)' : ''}`.slice(0, 500),
      roll: roll as unknown as Prisma.InputJsonValue,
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
      kind: character.kind,
      /** Ficha de NPC (segredos, notas…): esta rota só responde ao dono e ao Mestre. */
      npc: npcOf(character.kind, character.npc),
      level: character.level,
      photoUrl: character.photoUrl,
      className: character.class.name,
      archetype: character.class.archetype,
      attributes: character.attributes ? attributes : null,
      /** Dano Extra e Corpo (FOR + TAM), calculados na hora. */
      derived: character.attributes ? damageBonus(character.attributes) : null,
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
      /** Ficha própria do sistema (`fields` vazio = o sistema só usa a ficha base). */
      systemSheet: await this.systemSheet(character.id).then(({ fields, values }) => ({ fields, values })),
    }
  }

  /** Muda o valor atual de um recurso da ficha própria do sistema (entre 0 e o máximo). */
  async updateSheetResource(userId: number, tableId: number, tokenId: number, fieldId: string, current: number) {
    const token = await this.access.controllableCharacterToken(userId, tableId, tokenId)
    const { fields, values, stored } = await this.systemSheet(token.characterId)
    const field = fields.find((f) => f.id === fieldId && f.type === 'RECURSO')
    if (!field) throw new NotFoundException('Recurso não encontrado na ficha')
    const resource = readResource(values[field.id] ?? { max: 0 })
    const updated = readResource({ max: resource?.max ?? 0, current })!
    await this.prisma.character.update({
      where: { id: token.characterId },
      data: { systemSheet: { ...stored, [field.id]: updated } as Prisma.InputJsonValue },
    })
    this.events.sheetChanged(tableId, token.characterId, userId)
    return { field: field.id, value: updated }
  }

  /** Campos do sistema da ficha e os valores do personagem (`stored` = o JSON inteiro, para regravar). */
  private async systemSheet(characterId: number) {
    const character = await this.prisma.character.findUniqueOrThrow({
      where: { id: characterId },
      select: { systemSheet: true, system: { select: { sheetFields: true } } },
    })
    const fields = readSheetFields(character.system.sheetFields)
    const stored = character.systemSheet && typeof character.systemSheet === 'object' && !Array.isArray(character.systemSheet) ? character.systemSheet : {}
    return { fields, values: readSheetValues(fields, character.systemSheet), stored }
  }

  async updateInventory(userId: number, tableId: number, tokenId: number, inventory: string) {
    const token = await this.access.controllableCharacterToken(userId, tableId, tokenId)
    await this.prisma.character.update({ where: { id: token.characterId }, data: { inventory: inventory || null } })
    this.events.sheetChanged(tableId, token.characterId, userId)
    return { inventory }
  }

  async addMacro(userId: number, tableId: number, tokenId: number, dto: CreateMacroDto) {
    const token = await this.access.controllableCharacterToken(userId, tableId, tokenId)
    const parsed = parseRepeatFormula(dto.formula)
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

/**
 * Nível de sucesso pela regra do sistema da mesa. `natural` = soma dos dados que ficaram
 * (no d20/d100, o dado que valeu na vantagem/desvantagem; no 2d6, a soma dos dois).
 */
function testResult(
  rule: TestRule,
  test: TestRequest,
  result: ReturnType<typeof rollTerms>,
) {
  const dice = result.terms[0]
  const natural = dice && 'rolls' in dice ? dice.subtotal : result.total
  return {
    ...test,
    rule,
    natural,
    outcome: evaluateTest(rule, test.value, natural, result.total),
    thresholds: testThresholds(rule, test.value),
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
