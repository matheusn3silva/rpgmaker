import {
  addEntry,
  beginCombat,
  combatMessages,
  COMBAT_LIMITS,
  currentTokenId,
  endTurn,
  hasRolled,
  isRolling,
  moveEntry,
  nextRound,
  pendingEntries,
  pruneEntries,
  readEntries,
  recordInitiative,
  removeEntry,
  rollingCombat,
  turnChanged,
  type CombatEntry,
  type CombatState,
  type IsActive,
} from './initiative'

const e = (tokenId: number, initiative: number | null, dexterity = 10): CombatEntry => ({ tokenId, initiative, dexterity })
const all: IsActive = () => true
const ids = (s: CombatState) => s.entries.map((x) => x.tokenId)
const roll = { natural: 10, total: 10, outcome: 'NORMAL' as const }
/** Batalha já começada, com a fila nesta ordem de resultado. */
const started = (entries: CombatEntry[], isActive = all) => beginCombat({ round: 0, turn: 0, entries }, isActive)

describe('rolando a iniciativa', () => {
  it('o Mestre escolhe as peças: rodada 0, ninguém rolou, ninguém está na vez', () => {
    const s = rollingCombat([e(1, 7), e(2, null)])
    expect(s).toMatchObject({ round: 0, turn: 0 })
    expect(isRolling(s)).toBe(true)
    expect(pendingEntries(s).map((x) => x.tokenId)).toEqual([1, 2])
    expect(currentTokenId(s)).toBeNull()
  })

  it('cada um rola; quando todos rolaram, a ordem sai do resultado (empate: maior DES) e começa a rodada 1', () => {
    let s = rollingCombat([e(1, null), e(2, null), e(3, null, 14), e(4, null)])
    s = recordInitiative(s, 1, 3010, roll)
    s = recordInitiative(s, 2, 6020, roll)
    s = recordInitiative(s, 3, 3010, roll)
    expect(ids(s)).toEqual([1, 2, 3, 4]) // rolando, a ordem só sai no fim
    expect(pendingEntries(s).map((x) => x.tokenId)).toEqual([4])
    s = recordInitiative(s, 4, 1005, roll)
    s = beginCombat(s, all)
    expect(ids(s)).toEqual([2, 3, 1, 4])
    expect(s).toMatchObject({ round: 1, turn: 0 })
    expect(currentTokenId(s)).toBe(2)
    expect(s.entries[0]).toMatchObject({ initiative: 6020, roll })
  })

  it('tirar uma peça enquanto rolam não começa a batalha', () => {
    const s = removeEntry(rollingCombat([e(1, null), e(2, null)]), 1, all)
    expect(s).toMatchObject({ round: 0, turn: 0 })
    expect(ids(s)).toEqual([2])
  })
})

describe('fila de iniciativa', () => {
  it('finalizar a ação passa a vez; depois do último, a rodada vira sozinha', () => {
    let s = started([e(1, 3), e(2, 2)])
    s = endTurn(s, all)
    expect(currentTokenId(s)).toBe(2)
    expect(s.round).toBe(1)
    s = endTurn(s, all)
    expect(s).toMatchObject({ round: 2, turn: 0 })
  })

  it('a vez pula as peças mortas', () => {
    const dead = new Set([2])
    const alive = (id: number) => !dead.has(id)
    let s = started([e(1, 3), e(2, 2), e(3, 1)], alive)
    s = endTurn(s, alive)
    expect(currentTokenId(s)).toBe(3)
    // O primeiro morto: a rodada começa pelo próximo vivo
    expect(currentTokenId(started([e(2, 9), e(1, 3)], alive))).toBe(1)
  })

  it('ninguém vivo: a fila não trava (a rodada vira e a vez fica na posição 0)', () => {
    const s = endTurn(started([e(1, 3)], () => false), () => false)
    expect(s).toMatchObject({ round: 2, turn: 0 })
  })

  it('o Mestre passa a rodada: quem não agiu fica para a próxima', () => {
    const s = nextRound(started([e(1, 3), e(2, 2), e(3, 1)]), all)
    expect(s).toMatchObject({ round: 2, turn: 0 })
  })

  it('peça que entra no meio espera no fim (sem vez) até rolar; depois vai para o lugar dela', () => {
    let s = started([e(1, 10), e(2, 5)])
    s = endTurn(s, all) // vez do 2
    s = addEntry(s, e(3, null))
    expect(ids(s)).toEqual([1, 2, 3])
    s = endTurn(s, all) // o 3 não rolou: a rodada vira
    expect(s).toMatchObject({ round: 2, turn: 0 })
    s = endTurn(s, all) // vez do 2
    s = recordInitiative(s, 3, 20, roll)
    expect(ids(s)).toEqual([3, 1, 2])
    expect(currentTokenId(s)).toBe(2)
    expect(hasRolled(s.entries[0]!)).toBe(true)
    // Repetida não entra
    expect(addEntry(s, e(1, 0))).toBe(s)
  })

  it('entrar com resultado: na posição do número; empate com DES igual, depois', () => {
    const s = started([e(1, 10), e(2, 5)])
    expect(ids(addEntry(s, e(3, 20)))).toEqual([3, 1, 2])
    expect(ids(addEntry(s, e(4, 5)))).toEqual([1, 2, 4])
  })

  it('sair da batalha: se era a vez dela, a vez passa adiante (ou vira a rodada)', () => {
    let s = started([e(1, 3), e(2, 2), e(3, 1)])
    s = removeEntry(s, 1, all)
    expect(currentTokenId(s)).toBe(2)
    expect(s.round).toBe(1)
    s = endTurn(s, all) // vez do 3
    s = removeEntry(s, 3, all)
    expect(s).toMatchObject({ round: 2, turn: 0 })
    expect(ids(s)).toEqual([2])
    // Quem sai antes da vez atual não muda de quem é a vez
    let t = endTurn(started([e(1, 3), e(2, 2)]), all)
    t = removeEntry(t, 1, all)
    expect(currentTokenId(t)).toBe(2)
  })

  it('peças que saíram da cena saem da fila', () => {
    const s = pruneEntries(started([e(1, 3), e(2, 2), e(3, 1)]), new Set([2, 3]), all)
    expect(ids(s)).toEqual([2, 3])
    expect(currentTokenId(s)).toBe(2)
  })

  it('reordenar à mão mantém a vez', () => {
    let s = started([e(1, 3), e(2, 2), e(3, 1)])
    s = moveEntry(s, 3, 0)
    expect(ids(s)).toEqual([3, 1, 2])
    expect(currentTokenId(s)).toBe(1)
    expect(ids(moveEntry(s, 3, 99))).toEqual([1, 2, 3])
  })

  it('turnChanged: outra peça, outra rodada ou a batalha que começa', () => {
    const s = started([e(1, 3)])
    expect(turnChanged(s, s)).toBe(false)
    expect(turnChanged(s, endTurn(s, all))).toBe(true)
    expect(turnChanged(rollingCombat([e(1, null)]), s)).toBe(true)
  })

  it('readEntries descarta lixo e repetidos; filas antigas (Iniciativa digitada) continuam valendo', () => {
    expect(readEntries([{ tokenId: 1, initiative: 4.6, dexterity: 'x' }, { tokenId: 1 }, null, { tokenId: 'a' }])).toEqual([e(1, 5, 0)])
    expect(readEntries([{ tokenId: 2, initiative: null, dexterity: 12 }])).toEqual([e(2, null, 12)])
    expect(readEntries([{ tokenId: 3, initiative: 99_999_999, dexterity: 1, roll: { natural: 20, total: 20, outcome: 'CRITICO' } }])).toEqual([
      { tokenId: 3, initiative: COMBAT_LIMITS.initiative, dexterity: 1, roll: { natural: 20, total: 20, outcome: 'CRITICO' } },
    ])
    expect(readEntries([{ tokenId: 4, initiative: 1, dexterity: 1, roll: { natural: 'x' } }])).toEqual([e(4, 1, 1)])
    expect(readEntries('x')).toEqual([])
  })

  it('mensagens do chat', () => {
    expect(combatMessages.rolling('DES')).toBe('Rolem a iniciativa (teste de DES). A batalha começa quando todos rolarem.')
    expect(combatMessages.rolling(null)).toBe('Rolem a iniciativa. A batalha começa quando todos rolarem.')
    expect(combatMessages.started('Iris')).toBe('A batalha começou. Rodada 1: vez de Iris.')
    expect(combatMessages.round(2, 'Lobo')).toBe('Rodada 2: vez de Lobo.')
    expect(combatMessages.ended(1)).toBe('A batalha terminou.')
    expect(combatMessages.ended(3)).toBe('A batalha terminou depois de 3 rodadas.')
    expect(combatMessages.expired('Iris', ['Cego'])).toBe('Iris: Cego acabou.')
    expect(combatMessages.expired('Iris', ['Cego', 'Caído'])).toBe('Iris: Cego, Caído acabaram.')
    expect(combatMessages.skipped('Goblin', 'Atordoado')).toBe('Goblin perde a vez (Atordoado).')
  })
})
