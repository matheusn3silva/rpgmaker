import { describe, expect, it } from 'vitest'
import {
  battleStatus,
  battleTurnLabel,
  canEndTurn,
  combatantColor,
  combatantKind,
  combatants,
  currentCombatant,
  defaultCombatants,
  initiativeAsked,
  myPendingRolls,
  myTurnStarted,
  outsideBattle,
  rollLabel,
} from '@/domain/battle'
import type { BoardCombat, BoardToken } from '@/types/table.types'

const token = (id: number, name: string, over: Partial<BoardToken> = {}) => ({ id, name, ownerId: 1, dead: false, ...over }) as BoardToken
const iris = token(1, 'Iris', { ownerId: 7 })
const wolf = token(2, 'Lobo')
const crow = token(3, 'Corvo', { dead: true })
const tokens = [iris, wolf, crow]
const rolled = (natural: number, outcome: 'BOM' | 'NORMAL' | null = 'NORMAL') => ({ rolled: true, roll: { natural, total: natural, outcome } })
const combat: BoardCombat = {
  round: 2,
  turn: 1,
  rolling: false,
  currentTokenId: 2,
  entries: [
    { tokenId: 1, ...rolled(17, 'BOM') },
    { tokenId: 2, ...rolled(12) },
    { tokenId: 99, ...rolled(5) },
    { tokenId: 3, ...rolled(3) },
  ],
}
/** O Mestre pediu a iniciativa: a Iris (do jogador 7) e o Lobo (do Mestre) ainda não rolaram. */
const rolling: BoardCombat = {
  round: 0,
  turn: 0,
  rolling: true,
  currentTokenId: null,
  entries: [
    { tokenId: 1, rolled: false, roll: null },
    { tokenId: 2, rolled: false, roll: null },
    { tokenId: 3, rolled: false, roll: null },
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
    expect(canEndTurn(rolling, tokens, () => true)).toBe(false)
  })

  it('peças fora da batalha e as que entram por padrão (as vivas)', () => {
    expect(outsideBattle({ ...combat, entries: [{ tokenId: 1, rolled: true, roll: null }] }, tokens)).toEqual([wolf, crow])
    expect(defaultCombatants(tokens)).toEqual([1, 2])
  })

  it('texto da barra: só a rodada ou, rolando, quantos já rolaram; de quem é a vez vai na dica', () => {
    expect(battleStatus(combat, tokens)).toBe('Rodada 2')
    expect(battleTurnLabel(combat, tokens)).toBe('Vez de Lobo')
    expect(battleTurnLabel({ ...combat, currentTokenId: null }, tokens)).toBeNull()
    const oneRolled = { ...rolling, entries: [{ tokenId: 1, ...rolled(9) }, ...rolling.entries.slice(1)] }
    expect(battleStatus(oneRolled, tokens)).toBe('Iniciativa: 1 de 3 rolaram')
    expect(battleTurnLabel(oneRolled, tokens)).toBeNull()
  })

  it('resultado na fila: nível e dado no RPG Maker e no d100; o total nas regras sem níveis', () => {
    expect(rollLabel(rolled(17, 'BOM'), 'D20_TABELA')).toBe('Bom · 17')
    expect(rollLabel({ rolled: true, roll: { natural: 4, total: 4, outcome: 'EXTREMO' } }, 'D100_ABAIXO')).toBe('Extremo · 4')
    expect(rollLabel({ rolled: true, roll: { natural: 20, total: 23, outcome: 'CRITICO' } }, 'D20_MODIFICADOR')).toBe('23')
    expect(rollLabel({ rolled: true, roll: { natural: 11, total: 11, outcome: null } }, 'D20_TABELA')).toBe('11')
    expect(rollLabel({ rolled: true, roll: null }, 'D20_TABELA')).toBe('—')
    expect(rollLabel({ rolled: false, roll: null }, 'D20_TABELA')).toBeNull()
  })

  it('minhas peças para rolar: as vivas que ainda não rolaram (o Mestre rola as criaturas dele)', () => {
    expect(myPendingRolls(rolling, tokens, 7)).toEqual([iris])
    expect(myPendingRolls(rolling, tokens, 1)).toEqual([wolf]) // o Corvo morreu: o servidor rola
    expect(myPendingRolls(combat, tokens, 7)).toEqual([])
    expect(myPendingRolls(null, tokens, 7)).toEqual([])
    expect(myPendingRolls(rolling, tokens, undefined)).toEqual([])
  })

  it('"Role a iniciativa": só quando o pedido aparece para uma peça minha', () => {
    expect(initiativeAsked(null, rolling, tokens, 7)).toEqual([iris])
    expect(initiativeAsked(rolling, rolling, tokens, 7)).toEqual([])
    expect(initiativeAsked(rolling, combat, tokens, 7)).toEqual([])
    // Peça que entra no meio da batalha
    const added = { ...combat, entries: [...combat.entries, { tokenId: 4, rolled: false, roll: null }] }
    const knight = token(4, 'Cavaleiro', { ownerId: 7 })
    expect(initiativeAsked(combat, added, [...tokens, knight], 7)).toEqual([knight])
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
    expect(myTurnStarted(null, rolling, tokens, 7)).toBeNull()
  })
})

describe('cor de cada peça na fila (pedido do autor, 2026-12-14)', () => {
  const colors = new Map([
    [1, 'var(--chat-master)'],
    [7, 'var(--chat-1)'],
  ])
  const piece = (over: Partial<BoardToken>) => ({ ownerId: 1, character: null, npc: null, ...over }) as BoardToken

  it('personagem na cor do jogador dono (a do chat); o do Mestre, dourado', () => {
    const character = { id: 3 } as BoardToken['character']
    expect(combatantKind(piece({ character }))).toBe('character')
    expect(combatantColor(piece({ character, ownerId: 7 }), colors)).toBe('var(--chat-1)')
    expect(combatantColor(piece({ character, ownerId: 1 }), colors)).toBe('var(--chat-master)')
  })

  it('criatura vermelha e NPC laranja', () => {
    expect(combatantKind(piece({}))).toBe('creature')
    expect(combatantColor(piece({}), colors)).toBe('var(--c-danger)')
    const npc = { id: 2, imageUrl: null } as BoardToken['npc']
    expect(combatantKind(piece({ npc }))).toBe('npc')
    expect(combatantColor(piece({ npc }), colors)).toBe('var(--c-ember)')
  })
})
