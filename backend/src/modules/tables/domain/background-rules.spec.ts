import { BACKGROUND_LIMITS, DEFAULT_BACKGROUND, normalizePlacement } from './background-rules'

describe('normalizePlacement', () => {
  const current = { ...DEFAULT_BACKGROUND }

  it('muda só o que foi enviado', () => {
    expect(normalizePlacement(current, { x: -3.5 })).toEqual({ x: -3.5, y: 0, width: 20 })
    expect(normalizePlacement({ x: 2, y: 4, width: 30 }, { width: 12 })).toEqual({ x: 2, y: 4, width: 12 })
  })

  it('arredonda para centésimos de casa', () => {
    expect(normalizePlacement(current, { x: 1.23456, y: -0.005, width: 10.999 })).toEqual({ x: 1.23, y: 0, width: 11 })
  })

  it('mantém a largura entre o mínimo e o máximo', () => {
    expect(normalizePlacement(current, { width: 0.2 }).width).toBe(BACKGROUND_LIMITS.minWidth)
    expect(normalizePlacement(current, { width: 9999 }).width).toBe(BACKGROUND_LIMITS.maxWidth)
  })

  it('não deixa o mapa ir além do limite do tabuleiro', () => {
    const far = BACKGROUND_LIMITS.position + 50
    expect(normalizePlacement(current, { x: far, y: -far })).toMatchObject({ x: BACKGROUND_LIMITS.position, y: -BACKGROUND_LIMITS.position })
  })
})
