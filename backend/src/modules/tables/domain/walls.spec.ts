import { addWalls, normalizeWall, readWalls, removeWall, snapHalf, WALL_LIMITS } from './walls'

const ids = () => {
  let n = 0
  return () => `w${++n}`
}

describe('paredes (obstáculos da névoa)', () => {
  it('as pontas encaixam de meia em meia casa', () => {
    expect(snapHalf(2.26)).toBe(2.5)
    expect(snapHalf(-0.2)).toBe(-0)
    expect(normalizeWall({ x1: 0.1, y1: 0.2, x2: 3.9, y2: 0.24 })).toEqual({ x1: 0, y1: 0, x2: 4, y2: 0 })
  })

  it('sem comprimento ou comprida demais não vale', () => {
    expect(normalizeWall({ x1: 1, y1: 1, x2: 1.1, y2: 1.2 })).toBeNull()
    expect(normalizeWall({ x1: 0, y1: 0, x2: WALL_LIMITS.length + 1, y2: 0 })).toBeNull()
    expect(normalizeWall({ x1: Number.NaN, y1: 0, x2: 1, y2: 0 })).toBeNull()
  })

  it('juntar: ganha id, ignora inválidas e repetidas (inclusive ao contrário)', () => {
    const makeId = ids()
    const walls = addWalls([], [{ x1: 0, y1: 0, x2: 2, y2: 0 }, { x1: 2, y1: 0, x2: 0, y2: 0 }, { x1: 5, y1: 5, x2: 5, y2: 5 }], makeId)
    expect(walls).toEqual([{ id: 'w1', x1: 0, y1: 0, x2: 2, y2: 0 }])
  })

  it('limite da cena', () => {
    const full = Array.from({ length: WALL_LIMITS.perScene }, (_, i) => ({ id: String(i), x1: i, y1: 0, x2: i, y2: 1 }))
    expect(addWalls(full, [{ x1: -5, y1: 0, x2: -5, y2: 3 }], ids())).toBeNull()
  })

  it('tirar uma parede; a que não existe = null', () => {
    const walls = [{ id: 'a', x1: 0, y1: 0, x2: 1, y2: 0 }]
    expect(removeWall(walls, 'a')).toEqual([])
    expect(removeWall(walls, 'x')).toBeNull()
  })

  it('readWalls descarta lixo', () => {
    expect(readWalls([{ id: 'a', x1: 0, y1: 0, x2: 1, y2: 0 }, { x1: 0, y1: 0, x2: 1, y2: 0 }, null, 'x'])).toEqual([{ id: 'a', x1: 0, y1: 0, x2: 1, y2: 0 }])
    expect(readWalls('x')).toEqual([])
  })
})
