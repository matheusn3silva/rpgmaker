import { clampResource, clampTokenSize, clampVision, currentResource, isOccupied, isValidCell, nearestFreeCell, overlaps, BOARD_LIMIT } from './board-rules'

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

describe('peças grandes (tamanho N = N×N casas)', () => {
  it('tamanho entre 1 e 5; o que vier estranho vira 1', () => {
    expect(clampTokenSize(3)).toBe(3)
    expect(clampTokenSize(9)).toBe(5)
    expect(clampTokenSize(0)).toBe(1)
    expect(clampTokenSize(null)).toBe(1)
    expect(clampTokenSize(2.4)).toBe(2)
  })

  it('visão: 1 a 60 casas; vazia, zero ou estranha = sem visão própria', () => {
    expect(clampVision(6)).toBe(6)
    expect(clampVision(6.6)).toBe(7)
    expect(clampVision(500)).toBe(60)
    expect(clampVision(0)).toBeNull()
    expect(clampVision(null)).toBeNull()
    expect(clampVision(Number.NaN)).toBeNull()
  })

  it('sobreposição considera o lado das duas peças', () => {
    const ogre = { x: 0, y: 0, size: 2 }
    expect(overlaps(ogre, { x: 1, y: 1 })).toBe(true)
    expect(overlaps(ogre, { x: 2, y: 0 })).toBe(false)
    expect(overlaps(ogre, { x: -1, y: -1, size: 2 })).toBe(true)
    expect(overlaps(ogre, { x: -2, y: 0, size: 2 })).toBe(false)
  })

  it('isOccupied: a área inteira da peça grande conta', () => {
    const tokens = [{ id: 1, x: 0, y: 0, size: 3 }]
    expect(isOccupied({ x: 2, y: 2 }, tokens)).toBe(true)
    expect(isOccupied({ x: 3, y: 0 }, tokens)).toBe(false)
    // Crescer para 2×2 encostando no ogro
    expect(isOccupied({ x: 3, y: 0, size: 2 }, tokens)).toBe(false)
    expect(isOccupied({ x: 2, y: 2, size: 2 }, tokens)).toBe(true)
    expect(isOccupied({ x: 2, y: 3, size: 2 }, tokens)).toBe(false)
  })

  it('nearestFreeCell acha lugar onde a peça grande cabe inteira', () => {
    const tokens = [{ x: 1, y: 0 }]
    // 2×2 em (0,0) bateria na peça de (1,0)
    expect(nearestFreeCell({ x: 0, y: 0 }, tokens, 2)).toEqual({ x: -1, y: -1 })
    // Uma casa só cabe no próprio ponto
    expect(nearestFreeCell({ x: 0, y: 0 }, tokens)).toEqual({ x: 0, y: 0 })
    // Peça grande já no tabuleiro bloqueia todas as suas casas
    expect(nearestFreeCell({ x: 1, y: 1 }, [{ x: 0, y: 0, size: 2 }])).toEqual({ x: 2, y: 0 })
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
