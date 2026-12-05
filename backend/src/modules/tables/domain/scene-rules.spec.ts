import { fogRectCovers, nextSceneName, normalizeFogRect, pushFogRect, readFog, sceneDeleteError, SCENE_LIMITS } from './scene-rules'

const reveal = (x: number, y: number, w: number, h: number) => ({ x, y, w, h, reveal: true })
const hide = (x: number, y: number, w: number, h: number) => ({ x, y, w, h, reveal: false })

describe('normalizeFogRect', () => {
  it('arrasto para cima/esquerda vira largura e altura positivas, em casas inteiras', () => {
    expect(normalizeFogRect({ x: 5.5, y: 4.2, w: -3.2, h: -2, reveal: true })).toEqual({ x: 2, y: 2, w: 4, h: 3, reveal: true })
  })

  it('um toque (sem arrastar) vale uma casa', () => {
    expect(normalizeFogRect(reveal(3, 3, 0, 0))).toEqual(reveal(3, 3, 1, 1))
  })

  it('respeita o lado máximo', () => {
    expect(normalizeFogRect(reveal(0, 0, 5000, 2)).w).toBe(SCENE_LIMITS.fogSide)
  })
})

describe('pushFogRect', () => {
  it('acrescenta no fim (o último vale onde se cruzam)', () => {
    expect(pushFogRect([reveal(0, 0, 2, 2)], hide(1, 1, 3, 3))).toEqual([reveal(0, 0, 2, 2), hide(1, 1, 3, 3)])
  })

  it('tira os retângulos que ficam inteiros por baixo do novo', () => {
    const rects = [reveal(1, 1, 1, 1), reveal(5, 5, 2, 2), reveal(20, 20, 1, 1)]
    expect(pushFogRect(rects, reveal(0, 0, 10, 10))).toEqual([reveal(20, 20, 1, 1), reveal(0, 0, 10, 10)])
  })

  it('cobrir onde nada foi revelado não guarda nada', () => {
    expect(pushFogRect([], hide(0, 0, 4, 4))).toEqual([])
    expect(pushFogRect([reveal(0, 0, 2, 2)], hide(0, 0, 5, 5))).toEqual([])
  })

  it('passou do limite: null', () => {
    const rects = [reveal(0, 0, 1, 1), reveal(2, 0, 1, 1)]
    expect(pushFogRect(rects, reveal(4, 0, 1, 1), 2)).toBeNull()
  })
})

describe('fogRectCovers', () => {
  it('dentro, encostando nas bordas, conta', () => {
    expect(fogRectCovers({ x: 0, y: 0, w: 4, h: 4 }, { x: 2, y: 2, w: 2, h: 2 })).toBe(true)
    expect(fogRectCovers({ x: 0, y: 0, w: 4, h: 4 }, { x: 3, y: 3, w: 2, h: 2 })).toBe(false)
  })
})

describe('readFog', () => {
  it('ignora lixo e normaliza', () => {
    expect(readFog([reveal(0, 0, 2, 2), { x: 'a' }, null, { x: 1, y: 1, w: 1, h: 1 }])).toEqual([reveal(0, 0, 2, 2), reveal(1, 1, 1, 1)])
    expect(readFog('nada')).toEqual([])
  })
})

describe('cenas', () => {
  it('a cena ativa não pode ser apagada', () => {
    expect(sceneDeleteError(3, 3)).toMatch(/Ative outra/)
    expect(sceneDeleteError(4, 3)).toBeNull()
  })

  it('nome da próxima cena', () => {
    expect(nextSceneName(['Cena 1'])).toBe('Cena 2')
    expect(nextSceneName(['Taverna', 'Cena 3'])).toBe('Cena 4')
    expect(nextSceneName([])).toBe('Cena 1')
  })
})
