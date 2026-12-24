import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { TOKEN_INCLUDE, toBoardToken } from './board.mapper'
import { MESSAGE_INCLUDE, toChatMessage } from './chat.mapper'
import { parseFormula, parseRepeatFormula, rollRepeated, rollTerms, type RollResult } from './domain/dice'
import { evaluateTest, testFormula, testThresholds, type TestMode, type TestRule } from '../systems/domain/test-rules'
import { ATTRIBUTE_LABELS, type AttributeKey } from '../characters/domain/attributes'
import { damageBonus } from '../characters/domain/derived-stats'
import { skillUseError, skillUseFormula } from './domain/skill-use'
import { normalizeSkillTargeting, skillTargetUse, targetsMessage } from './domain/skill-targeting'
import { TableCombatService } from './table-combat.service'
import { resourceShortage, skillResourceFields, skillResourceUse } from '../systems/domain/skill-resource'
import type { CreateMacroDto, RollDto, UpdateSheetStatusDto } from './dto/play-input.dto'
import { sheetStatusChange, sheetStatusKeys } from './domain/sheet-status'
import { TableEvents } from './realtime/table-events'
import { TableAccess } from './table-access.service'
import {
  isRollable,
  listRollCell,
  numericValue,
  readResource,
  readSheetFields,
  readSheetValues,
  TABLE_EDITABLE_TYPES,
  tableFieldValue,
  type SheetField,
  type SheetValues,
} from '../systems/domain/sheet-template'
import { npcRollableField, readNpcSystemSheet } from '../npcs/domain/npc-system-sheet'
import { listRollFormula, sheetRollFormula, type BaseAttributes } from '../systems/domain/sheet-formula'
import { readEffects, testEffectNames, testModeWithEffects } from './domain/token-effects'
import { DEAD_TOKEN } from './domain/token-death'
import { BASE_PART_LABELS, hasPart, readBaseParts, readLifeField, type BasePart } from '../systems/domain/base-parts'

/** Recusa usar uma parte da ficha base que o sistema da ficha não tem. */
function requirePart(parts: readonly BasePart[], part: BasePart) {
  if (!hasPart(parts, part)) throw new BadRequestException(`O sistema desta ficha não usa ${BASE_PART_LABELS[part]}`)
}

/** Teste de perícia/atributo pedido. `effects` = efeitos da peça que mexem na vantagem/desvantagem. */
/** `attribute`: valor do atributo da perícia (ficha do sistema), para as regras que o usam. */
type TestRequest = { kind: 'PERICIA' | 'ATRIBUTO'; name: string; value: number; mode: TestMode; effects?: string[]; attribute?: number | null }

/** Tipo de teste com os efeitos da peça (vantagem e desvantagem se anulam) e os nomes deles. */
function modeFor(token: { effects: Prisma.JsonValue }, requested: TestMode = 'NORMAL'): Pick<TestRequest, 'mode' | 'effects'> {
  const effects = readEffects(token.effects)
  const names = testEffectNames(effects)
  return { mode: testModeWithEffects(requested, effects), ...(names.length ? { effects: names } : {}) }
}

/** Teste de um Atributo ou Perícia da ficha do sistema (de personagem ou de NPC). */
function sheetFieldTest(field: SheetField | null, values: SheetValues, mode: Pick<TestRequest, 'mode' | 'effects'>): TestRequest {
  if (!field) throw new NotFoundException('Campo da ficha não encontrado')
  return {
    kind: field.type === 'PERICIA' ? 'PERICIA' : 'ATRIBUTO',
    name: field.label,
    value: numericValue(values, field.id),
    ...(field.attribute ? { attribute: numericValue(values, field.attribute) } : {}),
    ...mode,
  }
}

/** Campos da ficha que rolam dados (sem teste): a Rolagem e as linhas da Lista. */
const rollsDice = (field: SheetField) => field.type === 'ROLAGEM' || field.type === 'LISTA'

/**
 * Dados de um campo da ficha, com os valores dos campos no lugar: a fórmula da ROLAGEM ou a
 * coluna Rolagem da linha pedida da LISTA (`listRow`, `listColumn`), com o nome para o chat.
 */
function sheetDiceRoll(
  field: SheetField,
  fields: SheetField[],
  values: SheetValues,
  dto: Pick<RollDto, 'listRow' | 'listColumn'>,
  base?: BaseAttributes,
): { formula: string; label: string } {
  if (field.type === 'LISTA') {
    const cell = listRollCell(field, values, dto.listRow, dto.listColumn)
    if (!cell) throw new NotFoundException('Rolagem da lista não encontrada')
    return { formula: listRollFormula(cell.formula, fields, values, base), label: cell.label }
  }
  const formula = sheetRollFormula(field, fields, values, base)
  if (!formula) throw new BadRequestException('Esta rolagem da ficha está sem fórmula')
  return { formula, label: field.label }
}

/** Mensagens por página do chat. */
export const MESSAGES_PAGE = 50

/** Habilidade sem dano escrito: a mensagem registra o uso, sem dados. */
const NO_ROLL: RollResult = { formula: '', terms: [], total: 0 }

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
    private readonly combat: TableCombatService,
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
      if (token.npcId && dto.sheetField !== undefined) {
        // NPC fora do RPG Maker: Atributos e Perícias da ficha de NPC do sistema rolam o teste
        if (token.dead) throw new BadRequestException(DEAD_TOKEN)
        const npc = await this.prisma.npc.findUnique({
          where: { id: token.npcId },
          select: { systemSheet: true, system: { select: { npcFields: true } } },
        })
        const sheet = readNpcSystemSheet(npc?.system.npcFields, npc?.systemSheet)
        const field = sheet.fields.find((f) => f.id === dto.sheetField)
        if (field && rollsDice(field)) {
          // Rolagem da ficha de NPC (1d20 + {Ataque}) ou de uma linha da Lista: rola os dados no chat, sem teste
          ;({ formula, label } = sheetDiceRoll(field, sheet.fields, sheet.values, dto))
        } else {
          test = sheetFieldTest(npcRollableField(sheet, dto.sheetField), sheet.values, modeFor(token, dto.mode))
        }
      } else if (dto.proficiencyId !== undefined || dto.attribute !== undefined || dto.sheetField !== undefined || dto.macroId !== undefined) {
        if (!token.characterId) throw new BadRequestException('Criaturas não têm ficha: use uma rolagem livre')
        if (token.dead) throw new BadRequestException(DEAD_TOKEN)
        const mode = modeFor(token, dto.mode)
        const { parts } = await this.systemSheet(token.characterId)
        if (dto.proficiencyId !== undefined) requirePart(parts, 'PERICIAS')
        if (dto.attribute !== undefined) requirePart(parts, 'ATRIBUTOS')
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
          if (field && rollsDice(field)) {
            // Rolagem da ficha do sistema (1d20 + {FOR}) ou de uma linha da Lista: {FOR}… usam os atributos da ficha base
            const base = hasPart(parts, 'ATRIBUTOS') ? await this.prisma.characterAttributes.findUnique({ where: { characterId: token.characterId } }) : null
            ;({ formula, label } = sheetDiceRoll(field, fields, values, dto, base ?? undefined))
          } else {
            test = sheetFieldTest(field && isRollable(field.type) ? field : null, values, mode)
          }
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
      formula = testFormula(rule, test.mode, test.value, test)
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
   * Usar habilidade (`domain/skill-use.ts`): no RPG Maker, gasta a Centelha da peça (e a Brasa,
   * se aprimorada); nos outros sistemas não há Centelha nem Brasa (nem aprimoramento). Rola o dano
   * escrito na descrição. Não há teste: habilidades não têm chance de erro.
   * Tudo numa mensagem só no chat; o dano (se houver) é a própria rolagem da mensagem.
   * Com alvos (`targeting` + `targetTokenIds`), o dano ou a cura rolados e o efeito da habilidade
   * vão para cada peça escolhida (`domain/skill-targeting.ts`, `TableCombatService.applySkill`).
   * Aprimorada, o efeito é o do aprimoramento (`upgradeEffect`), se a habilidade tiver um.
   */
  private async useSkill(userId: number, tableId: number, dto: RollDto) {
    if (dto.tokenId === undefined) throw new BadRequestException('Escolha o personagem que usa a habilidade')
    const token = await this.access.controllableCharacterToken(userId, tableId, dto.tokenId)
    if (token.dead) throw new BadRequestException(DEAD_TOKEN)
    const character = await this.prisma.character.findUniqueOrThrow({
      where: { id: token.characterId },
      select: { classId: true },
    })
    const { parts, fields, values, stored, lifeField } = await this.systemSheet(token.characterId)
    if (dto.skillOrigin !== 'class') requirePart(parts, 'HABILIDADES')
    const usesSpark = hasPart(parts, 'ARQUETIPO')
    // No RPG Maker, a Centelha que as habilidades gastam vem da classe: ficha sem classe não usa
    if (character.classId === null && (usesSpark || dto.skillOrigin === 'class')) {
      throw new BadRequestException('Escolha a classe da ficha para usar habilidades')
    }
    const skill =
      dto.skillOrigin === 'class'
        ? await this.prisma.skill.findFirst({ where: { id: dto.skillId, classId: character.classId ?? undefined } })
        : await this.prisma.characterSkill.findFirst({ where: { id: dto.skillId, characterId: token.characterId } })
    if (!skill) throw new NotFoundException('Habilidade não encontrada')

    const board = toBoardToken(token)
    const spark = board.spark ?? 0
    const embers = board.embers ?? 0
    const upgrade = dto.upgrade === true
    if (upgrade && !usesSpark) throw new BadRequestException('Este sistema não tem aprimoramento com Brasa')
    // Sem Centelha (outros sistemas), a habilidade não custa nada
    const sparkCost = usesSpark ? skill.sparkCost : 0
    const problem = skillUseError({ ...skill, sparkCost }, spark, upgrade, embers)
    if (problem) throw new BadRequestException(problem)
    // Fora do RPG Maker: o Recurso da ficha do sistema que a habilidade gasta (Mana, Energia…)
    const resourceUse = usesSpark ? null : skillResourceUse(skill, skillResourceFields(fields, lifeField))
    const resourceValue = resourceUse ? readResource(values[resourceUse.field.id] ?? null) : null
    const shortage = resourceUse ? resourceShortage(resourceUse.field.label, resourceUse.cost, resourceValue) : null
    if (shortage) throw new BadRequestException(shortage)
    // Alvos: conferidos antes de gastar qualquer coisa
    const saved = normalizeSkillTargeting(skill.targeting, skill.type)
    const targeting = skillTargetUse(saved, upgrade)
    const targetIds = dto.targetTokenIds ?? []
    if (targetIds.length && !targeting) {
      throw new BadRequestException(saved ? 'Esta habilidade só tem alvos quando aprimorada' : 'Esta habilidade não tem alvos')
    }
    if (targetIds.length) await this.combat.checkSkillTargets(userId, tableId, token.sceneId, targetIds)

    // Gasta a Centelha (e a Brasa, se aprimorada)
    const emberCost = upgrade ? skill.emberCost : 0
    if (sparkCost > 0 || emberCost > 0) {
      const updated = await this.prisma.tableToken.update({
        where: { id: token.id },
        data: { spark: spark - sparkCost, ...(emberCost > 0 ? { embers: embers - emberCost } : {}) },
        include: TOKEN_INCLUDE,
      })
      this.events.tokenUpdated(tableId, toBoardToken(updated), userId, await this.access.audienceOf(tableId, updated.sceneId))
    }
    if (resourceUse && resourceValue) {
      const spent = { max: resourceValue.max, current: resourceValue.current - resourceUse.cost }
      await this.prisma.character.update({
        where: { id: token.characterId },
        data: { systemSheet: { ...stored, [resourceUse.field.id]: spent } as Prisma.InputJsonValue },
      })
      this.events.sheetChanged(tableId, token.characterId, userId)
    }

    // Sem teste: o dano escrito (se houver) é rolado direto. Sem dano, a mensagem só registra o uso.
    const damageFormula = skillUseFormula(skill, upgrade)
    const parsedDamage = damageFormula ? parseFormula(damageFormula) : null
    const damage = parsedDamage?.ok ? rollTerms(parsedDamage.formula, parsedDamage.terms) : NO_ROLL
    const targets =
      targeting && targetIds.length
        ? await this.combat.applySkill(userId, tableId, targetIds, { roll: targeting.roll, damageType: targeting.damageType, amount: damage.total, effect: targeting.effect })
        : null

    const skillInfo = {
      name: skill.name,
      sparkCost,
      damageFormula,
      ...(upgrade ? { upgraded: true, emberCost } : {}),
      ...(resourceUse ? { resource: { label: resourceUse.field.label, cost: resourceUse.cost } } : {}),
      // O que o dado fez nos alvos e o efeito posto (só o nome e o ícone: os números ficam na peça)
      ...(targets && targeting
        ? {
            targetRoll: targeting.roll,
            targets,
            effect: targeting.effect && { name: targeting.effect.name, kind: targeting.effect.kind, icon: targeting.effect.icon },
          }
        : {}),
    }
    const roll = { ...damage, skill: skillInfo }
    return this.publish(tableId, {
      tableId,
      authorId: userId,
      characterName: board.name,
      text: `Usou ${skill.name}${upgrade ? ' (aprimorada)' : ''}${targets ? `. ${targetsMessage(targets)}` : ''}`.slice(0, 500),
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
    const { fields, values, parts, lifeField } = await this.systemSheet(character.id)
    // Só vai o que o sistema usa (as partes desligadas ficam guardadas, mas não aparecem)
    const has = (part: BasePart) => hasPart(parts, part)
    const withAttributes = has('ATRIBUTOS') && !!character.attributes
    return {
      tokenId: token.id,
      characterId: character.id,
      name: character.name,
      level: character.level,
      photoUrl: character.photoUrl,
      /** Partes da ficha base do RPG Maker que o sistema usa. */
      baseParts: parts,
      /** Classe (qualquer sistema); `archetype` só nas 3 oficiais do RPG Maker. */
      className: character.class?.name ?? null,
      archetype: character.class?.archetype ?? null,
      attributes: withAttributes ? attributes : null,
      /** Dano Extra (FOR + TAM), calculado na hora. */
      derived: withAttributes ? damageBonus(character.attributes!) : null,
      status: character.status && (has('ATRIBUTOS') || has('ARQUETIPO'))
        ? {
            /** Máximos (editáveis por dono e Mestre). Centelha e Brasa só com o Arquétipo; o resto só com os Atributos. */
            vitality: has('ATRIBUTOS') ? character.status.vitality : null,
            spark: has('ARQUETIPO') ? character.status.spark : null,
            embers: has('ARQUETIPO') ? character.status.embers : null,
            soul: has('ATRIBUTOS') ? character.status.soul : null,
            movement: has('ATRIBUTOS') ? character.status.movement : null,
          }
        : null,
      proficiencies: (has('PERICIAS') ? character.proficiencies : []).map((p) => ({
        id: p.proficiency.id,
        name: p.proficiency.name,
        category: p.proficiency.category,
        value: p.value,
      })),
      skills: [
        ...(character.class?.skills ?? []).map((s) => ({ ...pickSkill(s), origin: 'class' as const })),
        ...(has('HABILIDADES') ? character.skills : []).map((s) => ({ ...pickSkill(s), origin: 'character' as const })),
      ],
      macros: character.macros.map((m) => ({ id: m.id, name: m.name, formula: m.formula })),
      inventory: character.inventory ?? '',
      /**
       * Ficha própria do sistema (`fields` vazio = o sistema só usa a ficha base).
       * `lifeField` = o Recurso que é a Vida da peça (a mesa mostra na barra de Vida, não aqui).
       */
      systemSheet: { fields, values, lifeField },
    }
  }

  /**
   * Muda os máximos da ficha (Vida, Centelha, Brasa, Alma, Movimento): o dono ou o Mestre, na mesa.
   * As peças desse personagem nesta mesa recebem os máximos novos na hora.
   */
  async updateSheetStatus(userId: number, tableId: number, tokenId: number, dto: UpdateSheetStatusDto) {
    const token = await this.access.controllableCharacterToken(userId, tableId, tokenId)
    const character = await this.prisma.character.findUniqueOrThrow({
      where: { id: token.characterId },
      select: { classId: true, system: { select: { baseParts: true } } },
    })
    const parts = readBaseParts(character.system.baseParts)
    const allowed = sheetStatusKeys(hasPart(parts, 'ATRIBUTOS'), hasPart(parts, 'ARQUETIPO') && character.classId !== null)
    const change = sheetStatusChange(dto, allowed)
    if (!change) throw new BadRequestException('Nada para mudar nesta ficha')

    const status = await this.prisma.characterStatus.upsert({
      where: { characterId: token.characterId },
      update: change,
      create: { characterId: token.characterId, ...change },
      select: { vitality: true, spark: true, embers: true, soul: true, movement: true },
    })
    this.events.sheetChanged(tableId, token.characterId, userId)
    const rows = await this.prisma.tableToken.findMany({ where: { tableId, characterId: token.characterId }, include: TOKEN_INCLUDE })
    for (const row of rows) this.events.tokenUpdated(tableId, toBoardToken(row), userId, await this.access.audienceOf(tableId, row.sceneId))
    return status
  }

  /** Muda o valor atual de um recurso da ficha própria do sistema (entre 0 e o máximo). */
  /**
   * Campo da ficha do sistema que a mesa muda com toques (dono ou Mestre): o atual de um
   * Recurso, quantas Marcas ou o Marcador (`current` 1 = marcado, 0 = não).
   */
  async updateSheetResource(userId: number, tableId: number, tokenId: number, fieldId: string, current: number) {
    const token = await this.access.controllableCharacterToken(userId, tableId, tokenId)
    const { fields, values, stored } = await this.systemSheet(token.characterId)
    const field = fields.find((f) => f.id === fieldId && TABLE_EDITABLE_TYPES.includes(f.type))
    if (!field) throw new NotFoundException('Campo não encontrado na ficha')
    const updated = tableFieldValue(field, values, current)!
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
      select: { systemSheet: true, system: { select: { sheetFields: true, baseParts: true, lifeField: true } } },
    })
    const fields = readSheetFields(character.system.sheetFields)
    const parts = readBaseParts(character.system.baseParts)
    const stored = character.systemSheet && typeof character.systemSheet === 'object' && !Array.isArray(character.systemSheet) ? character.systemSheet : {}
    return {
      fields,
      values: readSheetValues(fields, character.systemSheet),
      stored,
      /** Partes da ficha base que o sistema usa e o Recurso que é a Vida na mesa. */
      parts,
      lifeField: readLifeField(fields, parts, character.system.lifeField),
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

function pickSkill(s: {
  id: number
  name: string
  type: string
  description: string
  sparkCost: number
  upgradeDescription: string | null
  emberCost: number
  resourceField: string | null
  resourceCost: number
  targeting: Prisma.JsonValue
}) {
  return {
    id: s.id,
    name: s.name,
    type: s.type,
    description: s.description,
    sparkCost: s.sparkCost,
    upgradeDescription: s.upgradeDescription,
    emberCost: s.emberCost,
    /** Fora do RPG Maker: o Recurso da ficha que a habilidade gasta (id do campo) e quanto. */
    resourceField: s.resourceField,
    resourceCost: s.resourceCost,
    /** Alvos e efeito: ao usar, a mesa pede as peças afetadas (`null` = sem alvos). */
    targeting: normalizeSkillTargeting(s.targeting, s.type),
  }
}
