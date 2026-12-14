import type { Archetype } from '@/domain/labels'
import type { TestMode, TestOutcome, TestRule, TestThresholds } from '@/domain/test-rules'
import type { SkillTargetRoll, SkillTargeting } from '@/domain/skill-targeting'
import type { EffectIcon, TokenEffect } from './table.types'
import type { CharacterAttributes, ProficiencyCategory } from './character.types'
import type { BasePart, SystemSheet } from './system.types'

/** Um termo da rolagem já rolado (dados ou número somado). */
export type RolledTerm =
  | { kind: 'dice'; sign: 1 | -1; count: number; sides: number; keep?: { mode: 'kh' | 'kl'; count: number }; rolls: number[]; kept: boolean[]; subtotal: number }
  | { kind: 'flat'; sign: 1 | -1; value: number; subtotal: number }

/** Teste de perícia/atributo pela regra do sistema da mesa (decidido no servidor). */
export interface RollTest {
  kind: 'PERICIA' | 'ATRIBUTO'
  name: string
  value: number
  mode: TestMode
  /** Efeitos da peça que mexem na vantagem/desvantagem (ex.: "Cego"); o `mode` já os considera. */
  effects?: string[]
  /** Perícia da ficha do sistema: valor do atributo dela (D&D, Ordem Paranormal). */
  attribute?: number | null
  /** Regra do sistema no momento da rolagem (mensagens antigas não têm: eram da tabela d20). */
  rule?: TestRule
  /** Os dados que valeram (na vantagem/desvantagem, o que ficou; no 2d6, a soma). */
  natural: number
  /** `null`: a regra não decide sozinha (d20 + valor: o Mestre compara com a dificuldade). */
  outcome: TestOutcome | null
  /** Limites de cada nível (`null` nas regras sem níveis). */
  thresholds: TestThresholds | null
}

/** Resultado calculado no servidor. */
/** Um alvo da habilidade (para o chat): sem números, a Vida de criaturas é segredo. */
export interface SkillTargetOutcome {
  name: string
  /** Estava morta: nada aconteceu nela. */
  dead?: boolean
  /** Já tinha o máximo de efeitos: o efeito não entrou. */
  full?: boolean
}

export interface RollResult {
  formula: string
  terms: RolledTerm[]
  total: number
  test?: RollTest
  /**
   * Habilidade usada. Desde 2026-12-10 não há teste: a rolagem da mensagem É o dano
   * (sem dano na descrição: `terms` vazio). Mensagens antigas trazem o teste do atributo do
   * arquétipo em `test` e o dano em `damage`.
   */
  skill?: {
    name: string
    sparkCost: number
    damageFormula: string | null
    upgraded?: boolean
    emberCost?: number
    /** Fora do RPG Maker: o Recurso da ficha que a habilidade gastou. */
    resource?: { label: string; cost: number }
    /** Habilidade com alvos: o que o dado fez neles, as peças e o efeito posto. */
    targetRoll?: SkillTargetRoll
    targets?: SkillTargetOutcome[]
    effect?: Pick<TokenEffect, 'name' | 'kind'> & { icon: EffectIcon | null } | null
  }
  /** Só nas mensagens antigas de habilidade: o dano (`null`: sem dano, ou o teste falhou). */
  damage?: Omit<RollResult, 'test' | 'skill' | 'damage'> | null
  /** Rolagem repetida (`3#1d20+3`): cada resultado, em ordem. Em cima fica o primeiro. */
  repeat?: RollResult[]
}

/** Mensagem do chat: texto, ou rolagem (`roll`; o `text` é o nome da rolagem). */
export interface ChatMessage {
  id: number
  text: string
  roll: RollResult | null
  characterName: string | null
  authorId: number
  authorName: string
  createdAt: string
}

export type RollInput =
  | { formula: string; label?: string; tokenId?: number }
  | { tokenId: number; proficiencyId: number; mode?: TestMode }
  | { tokenId: number; attribute: keyof CharacterAttributes; mode?: TestMode }
  /** Atributo, perícia ou Rolagem da ficha própria do sistema; numa Lista, a linha e a coluna Rolagem. */
  | { tokenId: number; sheetField: string; mode?: TestMode; listRow?: number; listColumn?: string }
  | { tokenId: number; macroId: number }
  | { tokenId: number; skillId: number; skillOrigin: 'class' | 'character'; upgrade?: boolean; mode?: TestMode; targetTokenIds?: number[] }

export interface SheetSkill {
  id: number
  name: string
  type: string
  description: string
  sparkCost: number
  upgradeDescription: string | null
  emberCost: number
  /** Fora do RPG Maker: o Recurso da ficha que a habilidade gasta (id do campo) e quanto. */
  resourceField: string | null
  resourceCost: number
  /** Alvos e efeito: ao usar, a mesa pede as peças afetadas (`null` = sem alvos). */
  targeting: SkillTargeting | null
  origin: 'class' | 'character'
}

export interface SheetMacro {
  id: number
  name: string
  formula: string
}

/** `GET /tables/:id/tokens/:tokenId/sheet`: ficha do personagem da peça. */
export interface TableSheet {
  tokenId: number
  characterId: number
  name: string
  level: number
  photoUrl: string | null
  /** Partes da ficha base que o sistema da ficha usa (o que não usa vem `null`/vazio). */
  baseParts?: BasePart[]
  className: string | null
  archetype: Archetype | null
  attributes: CharacterAttributes | null
  /**
   * Máximos da ficha (`null` = parte que o sistema não usa): Centelha e Brasa vêm do Arquétipo;
   * Vida, Alma e Movimento, dos Atributos. Dono e Mestre mudam pela mesa (`sheet-status`).
   */
  status: { vitality: number | null; spark: number | null; embers: number | null; soul: number | null; movement: number | null } | null
  /** Dano Extra (FOR + TAM). */
  derived: { damageBonus: string | null } | null
  proficiencies: { id: number; name: string; category: ProficiencyCategory; value: number }[]
  skills: SheetSkill[]
  macros: SheetMacro[]
  inventory: string
  /** Ficha própria do sistema (`fields` vazio = o sistema só usa a ficha base). */
  systemSheet?: SystemSheet
}
