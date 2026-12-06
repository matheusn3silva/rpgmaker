import type { Prisma } from '@prisma/client'
import { type CombatEntry, type CombatState, currentTokenId, pruneEntries, readEntries } from './domain/initiative'

/** O que cada peça da cena carrega para a batalha (nome, dono, morte, Iniciativa e DES da ficha). */
export const BATTLE_TOKEN_SELECT = {
  id: true,
  dead: true,
  ownerId: true,
  name: true,
  clone: true,
  character: {
    select: {
      name: true,
      status: { select: { initiative: true } },
      attributes: { select: { dexterity: true } },
    },
  },
} satisfies Prisma.TableTokenSelect

export type BattleToken = Prisma.TableTokenGetPayload<{ select: typeof BATTLE_TOKEN_SELECT }>

type CombatRow = { round: number; turn: number; entries: Prisma.JsonValue }

/** Estado guardado no banco (sem conferir as peças). */
export function combatState(row: CombatRow): CombatState {
  return { round: Math.max(row.round, 1), turn: Math.max(row.turn, 0), entries: readEntries(row.entries) }
}

/** Entrada da fila para uma peça: Iniciativa e DES da ficha (criaturas: 0, o Mestre digita). */
export function entryFor(token: BattleToken, initiative?: number): CombatEntry {
  return {
    tokenId: token.id,
    initiative: initiative ?? token.character?.status?.initiative ?? 0,
    dexterity: token.character?.attributes?.dexterity ?? 0,
  }
}

/** Estado com só as peças que ainda estão na cena (peça morta: a vez pula por ela). */
export function liveCombat(state: CombatState, tokens: { id: number; dead: boolean }[]): CombatState {
  const dead = new Set(tokens.filter((t) => t.dead).map((t) => t.id))
  return pruneEntries(state, new Set(tokens.map((t) => t.id)), (id) => !dead.has(id))
}

/** Batalha como o frontend recebe (`null` = sem batalha na cena). */
export function toBoardCombat(state: CombatState) {
  return {
    round: state.round,
    turn: state.turn,
    /** Peça na vez (`null` = fila vazia). */
    currentTokenId: currentTokenId(state),
    entries: state.entries.map((e) => ({ tokenId: e.tokenId, initiative: e.initiative })),
  }
}

export type BoardCombat = ReturnType<typeof toBoardCombat>

/** Batalha de uma cena para o tabuleiro: conferida com as peças que ainda estão lá. */
export function boardCombat(row: CombatRow | null, tokens: { id: number; dead: boolean }[]): BoardCombat | null {
  return row ? toBoardCombat(liveCombat(combatState(row), tokens)) : null
}
