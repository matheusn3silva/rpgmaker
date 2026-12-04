import { firstFreeCell, isInsideGrid, isOccupied, relocateOutside } from './board-rules'

describe('isInsideGrid', () => {
  it('aceita as casas de 0 até cols-1 / rows-1', () => {
    expect(isInsideGrid({ x: 0, y: 0 }, 3, 2)).toBe(true)
    expect(isInsideGrid({ x: 2, y: 1 }, 3, 2)).toBe(true)
  })

  it('recusa casas fora, negativas ou fracionadas', () => {
    expect(isInsideGrid({ x: 3, y: 0 }, 3, 2)).toBe(false)
    expect(isInsideGrid({ x: 0, y: 2 }, 3, 2)).toBe(false)
    expect(isInsideGrid({ x: -1, y: 0 }, 3, 2)).toBe(false)
    expect(isInsideGrid({ x: 1.5, y: 0 }, 3, 2)).toBe(false)
  })
})

describe('isOccupied', () => {
  const tokens = [{ id: 1, x: 2, y: 3 }]

  it('detecta outra peça na casa', () => {
    expect(isOccupied({ x: 2, y: 3 }, tokens)).toBe(true)
    expect(isOccupied({ x: 2, y: 4 }, tokens)).toBe(false)
  })

  it('ignora a própria peça (soltar no mesmo lugar não é conflito)', () => {
    expect(isOccupied({ x: 2, y: 3 }, tokens, 1)).toBe(false)
  })
})

describe('firstFreeCell', () => {
  it('lê linha por linha', () => {
    expect(firstFreeCell([], 3, 3)).toEqual({ x: 0, y: 0 })
    expect(firstFreeCell([{ x: 0, y: 0 }, { x: 1, y: 0 }], 3, 3)).toEqual({ x: 2, y: 0 })
    expect(firstFreeCell([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }], 3, 3)).toEqual({ x: 0, y: 1 })
  })

  it('devolve null com a grade cheia', () => {
    expect(firstFreeCell([{ x: 0, y: 0 }, { x: 1, y: 0 }], 2, 1)).toBeNull()
  })
})

describe('relocateOutside', () => {
  it('só move as peças que ficaram fora, para casas livres diferentes', () => {
    const tokens = [
      { id: 1, x: 0, y: 0 },
      { id: 2, x: 9, y: 0 },
      { id: 3, x: 0, y: 9 },
    ]
    expect(relocateOutside(tokens, 5, 5)).toEqual([
      { id: 2, x: 1, y: 0 },
      { id: 3, x: 2, y: 0 },
    ])
  })

  it('sem casa livre, a peça vai para o canto (nunca fica fora)', () => {
    expect(relocateOutside([{ id: 1, x: 0, y: 0 }, { id: 2, x: 5, y: 5 }], 1, 1)).toEqual([{ id: 2, x: 0, y: 0 }])
  })

  it('nada muda se todas estão dentro', () => {
    expect(relocateOutside([{ id: 1, x: 1, y: 1 }], 5, 5)).toEqual([])
  })
})
