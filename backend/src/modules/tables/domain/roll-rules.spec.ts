import { isRollDie, proficiencyFormula } from './roll-rules'

describe('roll-rules (modelo provisório da D3)', () => {
  it('perícia: 1dX + valor', () => {
    expect(proficiencyFormula(5, 20)).toBe('1d20+5')
    expect(proficiencyFormula(0, 12)).toBe('1d12')
    expect(proficiencyFormula(-2, 6)).toBe('1d6-2')
  })

  it('só os dados comuns de RPG', () => {
    expect(isRollDie(20)).toBe(true)
    expect(isRollDie(100)).toBe(true)
    expect(isRollDie(7)).toBe(false)
  })
})
