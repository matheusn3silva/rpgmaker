import { deathError, deathMessage } from './token-death'

describe('morte na mesa', () => {
  it('só morre quem está sem Vida', () => {
    expect(deathError(true, 0)).toBeNull()
    expect(deathError(true, 3)).toBe('Só uma peça sem Vida pode morrer')
  })

  it('reviver sempre pode (o Mestre desfaz)', () => {
    expect(deathError(false, 0)).toBeNull()
    expect(deathError(false, 5)).toBeNull()
  })

  it('aviso no chat', () => {
    expect(deathMessage('Iris', true)).toBe('Iris morreu.')
    expect(deathMessage('Iris', false)).toBe('Iris voltou à vida.')
  })
})
