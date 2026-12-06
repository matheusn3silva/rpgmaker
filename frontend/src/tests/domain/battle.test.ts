import { describe, expect, it } from 'vitest'
import { battleStatus, canEndTurn, combatants, currentCombatant, defaultCombatants, initiativeValue, myTurnStarted, outsideBattle } from '@/domain/battle'
import type { BoardCombat, BoardToken } from '@/types/table.types'

const token = (id: number, name: string, over: Partial<BoardToken> = {}) => ({ id, name, ownerId: 1, dead: false, ...over }) as BoardToken
const iris = token(1, 'Iris', { ownerId: 7 })
const wolf = token(2, 'Lobo')
const crow = token(3, 'Corvo', { dead: true })
const tokens = [iris, wolf, crow]
const combat: BoardCombat = {
  round: 2,
  turn: 1,
  currentTokenId: 2,
  entries: [
    { tokenId: 1, initiative: 12 },
    { tokenId: 2, initiative: 8 },
    { tokenId: 99, initiative: 5 },
    { tokenId: 3, initiative: 0 },
  ],
}

describe('batalha (tela)', () => {
  it('a fila mostra só as peças que estão no tabuleiro, na ordem, com quem está na vez', () => {
    const list = combatants(combat, tokens)
    expect(list.map((c) => [c.token.name, c.position, c.current])).toEqual([
      ['Iris', 0, false],
      ['Lobo', 1, true],
      ['Corvo', 2, false],
    ])
  })

  it('quem está na vez e quem pode finalizar a ação', () => {
    expect(currentCombatant(combat, tokens)).toBe(wolf)
    expect(currentCombatant(null, tokens)).toBeNull()
    expect(currentCombatant({ ...combat, currentTokenId: 99 }, tokens)).toBeNull()
    expect(canEndTurn(combat, tokens, (t) => t.ownerId === 1)).toBe(true)
    expect(canEndTurn(combat, tokens, (t) => t.ownerId === 7)).toBe(false)
  })

  it('peças fora da batalha e as que entram por padrão (as vivas)', () => {
    expect(outsideBattle({ ...combat, entries: [{ tokenId: 1, initiative: 0 }] }, tokens)).toEqual([wolf, crow])
    expect(defaultCombatants(tokens)).toEqual([1, 2])
  })

  it('texto da barra', () => {
    expect(battleStatus(combat, tokens)).toBe('Rodada 2 · Vez de Lobo')
    expect(battleStatus({ ...combat, currentTokenId: null }, tokens)).toBe('Rodada 2')
  })

  it('Iniciativa digitada', () => {
    expect(initiativeValue('7')).toBe(7)
    expect(initiativeValue(' -3 ')).toBe(-3)
    expect(initiativeValue('')).toBeNull()
    expect(initiativeValue('abc')).toBeNull()
    expect(initiativeValue('5000')).toBeNull()
  })

  it('"Sua vez": só quando a vez chega numa peça minha', () => {
    const before = { ...combat, currentTokenId: 2 }
    const mine = { ...combat, currentTokenId: 1 }
    expect(myTurnStarted(before, mine, tokens, 7)).toBe(iris)
    expect(myTurnStarted(mine, mine, tokens, 7)).toBeNull()
    expect(myTurnStarted(mine, { ...mine, round: 3 }, tokens, 7)).toBe(iris)
    expect(myTurnStarted(before, mine, tokens, 8)).toBeNull()
    expect(myTurnStarted(before, null, tokens, 7)).toBeNull()
    expect(myTurnStarted(null, mine, tokens, 7)).toBe(iris)
  })
})
