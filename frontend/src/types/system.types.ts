import type { TestRule } from '@/domain/test-rules'

export interface QuickRoll {
  name: string
  formula: string
}

/** Item de `GET /systems` (o oficial, os seus e os públicos). */
export interface SystemSummary {
  id: number
  /** Só o oficial tem chave ("RPGMAKER"). */
  key: string | null
  name: string
  description: string
  testRule: TestRule
  isPublic: boolean
  official: boolean
  isMine: boolean
  ownerName: string | null
  /** Em quantas mesas está (só nos seus). */
  tableCount: number | null
}

/** `GET /systems/:id`. */
export interface SystemDetail extends SystemSummary {
  /** Livro de regras em Markdown (o oficial é mostrado a partir do código). */
  rules: string
  quickRolls: QuickRoll[]
  canEdit: boolean
  /** Pode escolher para uma mesa (o privado de outra pessoa só aparece por causa de uma mesa). */
  canUse: boolean
}

export interface SystemInput {
  name: string
  description: string
  rules: string
  testRule: TestRule
  quickRolls: QuickRoll[]
  isPublic: boolean
}
