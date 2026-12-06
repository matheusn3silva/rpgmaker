import {
  addEntry,
  combatMessages,
  COMBAT_LIMITS,
  currentTokenId,
  endTurn,
  moveEntry,
  nextRound,
  pruneEntries,
  readEntries,
  removeEntry,
  setInitiative,
  startCombat,
  turnChanged,
  type CombatEntry,
  type CombatState,
} from './initiative'

const e = (tokenId: number, initiative: number, dexterity = 10): CombatEntry => ({ tokenId, initiative, dexterity })
const all = () => true
const ids = (s: CombatState) => s.entries.map((x) => x.tokenId)

describe('fila de iniciativa', () => {
  it('começa em ordem de Iniciativa; empate: maior DES; rodada 1, vez do primeiro', () => {
    const s = startCombat([e(1, 10), e(2, 15), e(3, 10, 14), e(4, 3)], all)
    expect(ids(s)).toEqual([2, 3, 1, 4])
    expect(s).toMatchObject({ round: 1, turn: 0 })
    expect(currentTokenId(s)).toBe(2)
  })

  it('finalizar a ação passa a vez; depois do último, a rodada vira sozinha', () => {
    let s = startCombat([e(1, 3), e(2, 2)], all)
    s = endTurn(s, all)
    expect(currentTokenId(s)).toBe(2)
    expect(s.round).toBe(1)
    s = endTurn(s, all)
    expect(s).toMatchObject({ round: 2, turn: 0 })
  })

  it('a vez pula as peças mortas', () => {
    const dead = new Set([2])
    const alive = (id: number) => !dead.has(id)
    let s = startCombat([e(1, 3), e(2, 2), e(3, 1)], alive)
    s = endTurn(s, alive)
    expect(currentTokenId(s)).toBe(3)
    // O primeiro morto: a rodada começa pelo próximo vivo
    const s2 = startCombat([e(2, 9), e(1, 3)], alive)
    expect(currentTokenId(s2)).toBe(1)
  })

  it('ninguém vivo: a fila não trava (a rodada vira e a vez fica na posição 0)', () => {
    const s = endTurn(startCombat([e(1, 3)], () => false), () => false)
    expect(s).toMatchObject({ round: 2, turn: 0 })
  })

  it('o Mestre passa a rodada: quem não agiu fica para a próxima', () => {
    let s = startCombat([e(1, 3), e(2, 2), e(3, 1)], all)
    s = nextRound(s, all)
    expect(s).toMatchObject({ round: 2, turn: 0 })
  })

  it('entrar na batalha: na posição da Iniciativa, sem tirar a vez de ninguém', () => {
    let s = startCombat([e(1, 10), e(2, 5)], all)
    s = endTurn(s, all) // vez do 2
    s = addEntry(s, e(3, 20))
    expect(ids(s)).toEqual([3, 1, 2])
    expect(currentTokenId(s)).toBe(2)
    // Empate com DES igual: entra depois
    expect(ids(addEntry(s, e(4, 5)))).toEqual([3, 1, 2, 4])
    // Repetida não entra
    expect(addEntry(s, e(1, 0))).toBe(s)
  })

  it('sair da batalha: se era a vez dela, a vez passa adiante (ou vira a rodada)', () => {
    let s = startCombat([e(1, 3), e(2, 2), e(3, 1)], all)
    s = removeEntry(s, 1, all)
    expect(currentTokenId(s)).toBe(2)
    expect(s.round).toBe(1)
    s = endTurn(s, all) // vez do 3
    s = removeEntry(s, 3, all)
    expect(s).toMatchObject({ round: 2, turn: 0 })
    expect(ids(s)).toEqual([2])
    // Quem sai antes da vez atual não muda de quem é a vez
    let t = endTurn(startCombat([e(1, 3), e(2, 2)], all), all)
    t = removeEntry(t, 1, all)
    expect(currentTokenId(t)).toBe(2)
  })

  it('peças que saíram da cena saem da fila', () => {
    const s = pruneEntries(startCombat([e(1, 3), e(2, 2), e(3, 1)], all), new Set([2, 3]), all)
    expect(ids(s)).toEqual([2, 3])
    expect(currentTokenId(s)).toBe(2)
  })

  it('reordenar à mão mantém a vez', () => {
    let s = startCombat([e(1, 3), e(2, 2), e(3, 1)], all)
    s = moveEntry(s, 3, 0)
    expect(ids(s)).toEqual([3, 1, 2])
    expect(currentTokenId(s)).toBe(1)
    expect(ids(moveEntry(s, 3, 99))).toEqual([1, 2, 3])
  })

  it('mudar a Iniciativa reposiciona só aquela peça; a vez continua com quem estava', () => {
    let s = startCombat([e(1, 10), e(2, 5), e(3, 0)], all)
    s = setInitiative(s, 3, 7)
    expect(ids(s)).toEqual([1, 3, 2])
    expect(currentTokenId(s)).toBe(1)
    s = setInitiative(s, 1, -1)
    expect(ids(s)).toEqual([3, 2, 1])
    expect(currentTokenId(s)).toBe(1)
    expect(s.entries[2]!.initiative).toBe(-1)
    expect(setInitiative(s, 1, 5000).entries[0]!.initiative).toBe(COMBAT_LIMITS.initiative)
  })

  it('turnChanged: outra peça ou outra rodada', () => {
    const s = startCombat([e(1, 3)], all)
    expect(turnChanged(s, s)).toBe(false)
    expect(turnChanged(s, endTurn(s, all))).toBe(true)
  })

  it('readEntries descarta lixo e repetidos', () => {
    expect(readEntries([{ tokenId: 1, initiative: 4.6, dexterity: 'x' }, { tokenId: 1 }, null, { tokenId: 'a' }])).toEqual([e(1, 5, 0)])
    expect(readEntries('x')).toEqual([])
  })

  it('mensagens do chat', () => {
    expect(combatMessages.started('Iris')).toBe('A batalha começou. Rodada 1: vez de Iris.')
    expect(combatMessages.round(2, 'Lobo')).toBe('Rodada 2: vez de Lobo.')
    expect(combatMessages.ended(1)).toBe('A batalha terminou.')
    expect(combatMessages.ended(3)).toBe('A batalha terminou depois de 3 rodadas.')
    expect(combatMessages.expired('Iris', ['Cego'])).toBe('Iris: Cego acabou.')
    expect(combatMessages.expired('Iris', ['Cego', 'Caído'])).toBe('Iris: Cego, Caído acabaram.')
  })
})
