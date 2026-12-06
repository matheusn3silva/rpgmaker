import { DRAWING_LIMITS, DRAWING_TRASH_MS, drawingPointsError, normalizePoints, trashCutoff } from './drawing-rules'

describe('drawingPointsError', () => {
  it('traço livre precisa de pelo menos 2 pontos', () => {
    expect(drawingPointsError({ shape: 'free', points: [0, 0, 1, 1] })).toBeNull()
    expect(drawingPointsError({ shape: 'free', points: [0, 0] })).toBe('Desenho muito curto')
  })

  it('formas têm exatamente 2 pontos', () => {
    expect(drawingPointsError({ shape: 'rect', points: [0, 0, 2, 3] })).toBeNull()
    expect(drawingPointsError({ shape: 'circle', points: [0, 0, 1, 1, 2, 2] })).toMatch(/exatamente 2 pontos/)
  })

  it('recusa número ímpar de valores, valores inválidos ou longe demais', () => {
    expect(drawingPointsError({ shape: 'line', points: [0, 0, 1] })).toBe('Desenho inválido')
    expect(drawingPointsError({ shape: 'line', points: [0, 0, Number.NaN, 1] })).toBe('Desenho fora do tabuleiro')
    expect(drawingPointsError({ shape: 'line', points: [0, 0, 99999, 1] })).toBe('Desenho fora do tabuleiro')
  })

  it('limita o tamanho do traço livre', () => {
    const points = Array.from({ length: (DRAWING_LIMITS.maxPoints + 1) * 2 }, (_, i) => i / 100)
    expect(drawingPointsError({ shape: 'free', points })).toMatch(/muito longo/)
  })
})

describe('normalizePoints', () => {
  it('arredonda para centésimos de casa', () => {
    expect(normalizePoints([1.23456, -0.005, 2])).toEqual([1.23, -0, 2])
  })
})

describe('trashCutoff (lixeira dos desenhos)', () => {
  it('guarda os desenhos apagados por uma hora', () => {
    const now = new Date('2026-12-05T20:00:00Z')
    expect(DRAWING_TRASH_MS).toBe(60 * 60 * 1000)
    expect(trashCutoff(now).toISOString()).toBe('2026-12-05T19:00:00.000Z')
  })
})
