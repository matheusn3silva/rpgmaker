import { clampResource, currentResource, isOccupied, isValidCell, nearestFreeCell, BOARD_LIMIT } from './board-rules'

describe('isValidCell', () => {
  it('aceita casas inteiras, inclusive negativas (grade infinita)', () => {
    expect(isValidCell({ x: 0, y: 0 })).toBe(true)
    expect(isValidCell({ x: -40, y: 125 })).toBe(true)
  })

  it('recusa casas fracionadas ou além do limite de segurança', () => {
    expect(isValidCell({ x: 1.5, y: 0 })).toBe(false)
    expect(isValidCell({ x: BOARD_LIMIT + 1, y: 0 })).toBe(false)
    expect(isValidCell({ x: 0, y: -BOARD_LIMIT - 1 })).toBe(false)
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

describe('nearestFreeCell', () => {
  it('usa o ponto pedido se estiver livre', () => {
    expect(nearestFreeCell({ x: 5, y: -2 }, [{ x: 0, y: 0 }])).toEqual({ x: 5, y: -2 })
  })

  it('ocupado: vai para a casa livre mais próxima (anel de volta)', () => {
    expect(nearestFreeCell({ x: 0, y: 0 }, [{ x: 0, y: 0 }])).toEqual({ x: -1, y: -1 })
  })

  it('pula as casas ocupadas do anel', () => {
    const ring = [
      { x: 0, y: 0 },
      { x: -1, y: -1 },
      { x: 0, y: -1 },
    ]
    expect(nearestFreeCell({ x: 0, y: 0 }, ring)).toEqual({ x: 1, y: -1 })
  })
})

describe('clampResource / currentResource', () => {
  it('mantém a Vida entre 0 e o máximo', () => {
    expect(clampResource(-3, 20)).toBe(0)
    expect(clampResource(25, 20)).toBe(20)
    expect(clampResource(7.6, 20)).toBe(8)
  })

  it('valor nunca mexido (null) = cheio', () => {
    expect(currentResource(null, 20)).toBe(20)
    expect(currentResource(12, 20)).toBe(12)
    expect(currentResource(30, 20)).toBe(20)
  })
})
