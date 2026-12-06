import { canEditJournalEntry } from './journal-rules'

describe('canEditJournalEntry', () => {
  const player = { userId: 2, isMaster: false }
  const master = { userId: 1, isMaster: true }

  it('o autor edita a própria entrada', () => {
    expect(canEditJournalEntry({ authorId: 2 }, player)).toBe(true)
  })

  it('o jogador não edita a entrada de outro', () => {
    expect(canEditJournalEntry({ authorId: 3 }, player)).toBe(false)
  })

  it('o Mestre edita qualquer entrada, inclusive a de quem excluiu a conta', () => {
    expect(canEditJournalEntry({ authorId: 3 }, master)).toBe(true)
    expect(canEditJournalEntry({ authorId: null }, master)).toBe(true)
  })

  it('entrada sem autor: só o Mestre', () => {
    expect(canEditJournalEntry({ authorId: null }, player)).toBe(false)
  })
})
