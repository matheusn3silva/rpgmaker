import type { Prisma } from '@prisma/client'
import { DEFAULT_ATTRIBUTE_VALUE } from '../characters/domain/attributes'
import { npcInitiativeValue, readNpcSystemSheet } from '../npcs/domain/npc-system-sheet'
import { initiativeSource, readBaseParts, type InitiativeSource } from '../systems/domain/base-parts'
import { numericValue, readSheetFields, readSheetValues, type SheetField } from '../systems/domain/sheet-template'
import { DEFAULT_TEST_RULE, TEST_RULES, type TestRule } from '../systems/domain/test-rules'
import { type CombatEntry, type CombatState, currentTokenId, isRolling, pruneEntries, readEntries } from './domain/initiative'

/** O que cada peça da cena carrega para a batalha (nome, dono, morte e o que o teste de iniciativa usa). */
export const BATTLE_TOKEN_SELECT = {
  id: true,
  dead: true,
  ownerId: true,
  name: true,
  clone: true,
  /** DES da criatura. */
  dexterity: true,
  /** Efeitos com vantagem/desvantagem nos testes valem também para a iniciativa. */
  effects: true,
  character: {
    select: {
      name: true,
      systemSheet: true,
      attributes: { select: { dexterity: true } },
    },
  },
  /** NPC fora do RPG Maker: o Atributo da iniciativa pode estar na ficha de NPC do sistema. */
  npc: { select: { systemSheet: true, system: { select: { npcFields: true } } } },
} satisfies Prisma.TableTokenSelect

export type BattleToken = Prisma.TableTokenGetPayload<{ select: typeof BATTLE_TOKEN_SELECT }>

/** O que o sistema da mesa diz sobre o teste de iniciativa. */
export interface InitiativeRules {
  rule: TestRule
  source: InitiativeSource
  fields: SheetField[]
}

/** Sistema da mesa como o banco devolve. */
export const INITIATIVE_SYSTEM_SELECT = { testRule: true, sheetFields: true, baseParts: true, initiativeField: true } satisfies Prisma.RpgSystemSelect

export function initiativeRules(system: Prisma.RpgSystemGetPayload<{ select: typeof INITIATIVE_SYSTEM_SELECT }>): InitiativeRules {
  const fields = readSheetFields(system.sheetFields)
  const rule = (TEST_RULES as readonly string[]).includes(system.testRule) ? (system.testRule as TestRule) : DEFAULT_TEST_RULE
  return { rule, source: initiativeSource(fields, readBaseParts(system.baseParts), system.initiativeField), fields }
}

/** Nome curto do atributo da iniciativa ("DES", "Destreza"…); `null` = sem atributo (1d20). */
export function initiativeAttribute(source: InitiativeSource): string | null {
  if (!source) return null
  return source.kind === 'DES' ? 'DES' : source.label
}

/**
 * Valor do atributo de iniciativa da peça: a DES da ficha (ou o Atributo escolhido pelo
 * sistema) e, nas criaturas e nos NPCs, a DES deles (o NPC usa o Atributo escolhido se a ficha
 * de NPC do sistema o tiver preenchido). `null` = o sistema não tem atributo (rola 1d20).
 */
export function initiativeValueOf(token: BattleToken, rules: InitiativeRules): number | null {
  const { source } = rules
  if (!source) return null
  if (!token.character) {
    if (!token.npc || source.kind !== 'CAMPO') return token.dexterity
    const sheet = readNpcSystemSheet(token.npc.system.npcFields, token.npc.systemSheet)
    return npcInitiativeValue(sheet, source.id) ?? token.dexterity
  }
  if (source.kind === 'DES') return token.character.attributes?.dexterity ?? DEFAULT_ATTRIBUTE_VALUE
  return numericValue(readSheetValues(rules.fields, token.character.systemSheet), source.id)
}

type CombatRow = { round: number; turn: number; entries: Prisma.JsonValue }

/** Estado guardado no banco (sem conferir as peças). */
export function combatState(row: CombatRow): CombatState {
  return { round: Math.max(row.round, 0), turn: Math.max(row.turn, 0), entries: readEntries(row.entries) }
}

/** Entrada da fila para uma peça que ainda vai rolar a iniciativa (o valor do atributo desempata). */
export function entryFor(token: BattleToken, rules: InitiativeRules): CombatEntry {
  return { tokenId: token.id, initiative: null, dexterity: initiativeValueOf(token, rules) ?? 0 }
}

/** Estado com só as peças que ainda estão na cena (peça morta: a vez pula por ela). */
export function liveCombat(state: CombatState, tokens: { id: number; dead: boolean }[]): CombatState {
  const dead = new Set(tokens.filter((t) => t.dead).map((t) => t.id))
  return pruneEntries(state, new Set(tokens.map((t) => t.id)), (id) => !dead.has(id))
}

/** Batalha como o frontend recebe (`null` = sem batalha na cena). */
export function toBoardCombat(state: CombatState) {
  return {
    /** 0 = rolando a iniciativa. */
    round: state.round,
    turn: state.turn,
    /** Rolando a iniciativa: a batalha começa quando todos rolarem. */
    rolling: isRolling(state),
    /** Peça na vez (`null` = fila vazia ou rolando a iniciativa). */
    currentTokenId: currentTokenId(state),
    entries: state.entries.map((e) => ({
      tokenId: e.tokenId,
      /** Já rolou a iniciativa. */
      rolled: e.initiative !== null,
      /** O teste (`null` = ainda não rolou, ou fila antiga, de Iniciativa digitada). */
      roll: e.roll ?? null,
    })),
  }
}

export type BoardCombat = ReturnType<typeof toBoardCombat>

/** Batalha de uma cena para o tabuleiro: conferida com as peças que ainda estão lá. */
export function boardCombat(row: CombatRow | null, tokens: { id: number; dead: boolean }[]): BoardCombat | null {
  return row ? toBoardCombat(liveCombat(combatState(row), tokens)) : null
}
