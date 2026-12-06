import { parseFormula } from '../../tables/domain/dice'

/** Chave do sistema oficial do app (criado na migration, sem dono). */
export const OFFICIAL_SYSTEM_KEY = 'RPGMAKER'

export const SYSTEM_LIMITS = {
  name: 60,
  description: 300,
  /** Livro de regras (Markdown). */
  rules: 20_000,
  quickRolls: 12,
  quickRollName: 40,
  quickRollFormula: 100,
  /** Sistemas por usuário. */
  perUser: 20,
} as const

/** O que a política precisa saber de um sistema. */
export interface SystemAccessInfo {
  key: string | null
  ownerId: number | null
  isPublic: boolean
}

/**
 * Quem pode fazer o quê com um sistema de RPG.
 * - O oficial (RPG Maker) e os prontos (D&D 5e SRD e Chamado de Cthulhu, os de regras oficiais grátis) vêm
 *   com o app (`key` preenchida): são de todos e ninguém edita; dá para fazer uma cópia.
 * - Um sistema privado só aparece para o dono; um público, para todos.
 * - Quem joga numa mesa vê o sistema dela, mesmo que seja privado de outra pessoa.
 */
export const SystemPolicy = {
  /** O sistema autoral do app (RPG Maker). */
  isOfficial: (s: SystemAccessInfo) => s.key === OFFICIAL_SYSTEM_KEY,
  /** Veio com o app (o oficial e os prontos). */
  isBuiltIn: (s: SystemAccessInfo) => s.key !== null,
  isOwner: (s: SystemAccessInfo, userId: number) => s.ownerId !== null && s.ownerId === userId,
  canEdit: (s: SystemAccessInfo, userId: number) => s.key === null && SystemPolicy.isOwner(s, userId),
  /** Escolher para uma mesa (nova ou trocar): oficial, público ou seu. */
  canUse: (s: SystemAccessInfo, userId: number) => s.key !== null || s.isPublic || SystemPolicy.isOwner(s, userId),
  canView: (s: SystemAccessInfo, userId: number, usedInMyTable: boolean) => SystemPolicy.canUse(s, userId) || usedInMyTable,
  /**
   * Ficha de personagem: além dos que pode usar, o sistema de uma mesa onde joga
   * (senão o jogador não faria ficha para a mesa com o sistema privado do Mestre).
   */
  canUseForSheet: (s: SystemAccessInfo, userId: number, usedInMyTable: boolean) => SystemPolicy.canUse(s, userId) || usedInMyTable,
}

/** Nome da cópia ("Cópia de X"), cortado no limite. */
export function copyName(name: string): string {
  return `Cópia de ${name}`.slice(0, SYSTEM_LIMITS.name).trimEnd()
}

export interface QuickRoll {
  name: string
  formula: string
}

export type QuickRollsResult = { ok: true; rolls: QuickRoll[] } | { ok: false; error: string }

/** Confere e limpa as rolagens rápidas (nome + fórmula válida; a fórmula sai normalizada). */
export function normalizeQuickRolls(input: { name: string; formula: string }[]): QuickRollsResult {
  if (input.length > SYSTEM_LIMITS.quickRolls) {
    return { ok: false, error: `Use no máximo ${SYSTEM_LIMITS.quickRolls} rolagens rápidas` }
  }
  const rolls: QuickRoll[] = []
  for (const item of input) {
    const name = item.name.trim()
    if (!name) return { ok: false, error: 'Dê um nome para cada rolagem rápida' }
    const parsed = parseFormula(item.formula)
    if (!parsed.ok) return { ok: false, error: `${name}: ${parsed.error}` }
    rolls.push({ name, formula: parsed.formula })
  }
  return { ok: true, rolls }
}

/** Lê as rolagens rápidas salvas (JSON) sem confiar no formato. */
export function readQuickRolls(value: unknown): QuickRoll[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) =>
    item && typeof item === 'object' && typeof item.name === 'string' && typeof item.formula === 'string'
      ? [{ name: item.name, formula: item.formula }]
      : [],
  )
}
