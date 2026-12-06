import {
  audienceHasPlayers,
  audienceIncludes,
  brushPointCount,
  fogBounds,
  fogRectCovers,
  nextSceneName,
  normalizeFogBrush,
  normalizeFogRect,
  playersIn,
  pushFogShape,
  readFog,
  sceneAudience,
  sceneDeleteError,
  SCENE_LIMITS,
  storedPlace,
} from './scene-rules'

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

describe('pushFogShape', () => {
  it('acrescenta no fim (o último vale onde se cruzam)', () => {
    expect(pushFogShape([reveal(0, 0, 2, 2)], hide(1, 1, 3, 3))).toEqual([reveal(0, 0, 2, 2), hide(1, 1, 3, 3)])
  })

  it('tira os retângulos que ficam inteiros por baixo do novo', () => {
    const rects = [reveal(1, 1, 1, 1), reveal(5, 5, 2, 2), reveal(20, 20, 1, 1)]
    expect(pushFogShape(rects, reveal(0, 0, 10, 10))).toEqual([reveal(20, 20, 1, 1), reveal(0, 0, 10, 10)])
  })

  it('cobrir onde nada foi revelado não guarda nada', () => {
    expect(pushFogShape([], hide(0, 0, 4, 4))).toEqual([])
    expect(pushFogShape([reveal(0, 0, 2, 2)], hide(0, 0, 5, 5))).toEqual([])
  })

  it('passou do limite: null', () => {
    const rects = [reveal(0, 0, 1, 1), reveal(2, 0, 1, 1)]
    expect(pushFogShape(rects, reveal(4, 0, 1, 1), 2)).toBeNull()
  })
})

describe('pincel da névoa', () => {
  const brush = (points: number[], r = 1, show = true) => ({ shape: 'brush' as const, points, r, reveal: show })

  it('normaliza: raio nos limites, pontos arredondados, sem repetidos seguidos nem lixo', () => {
    expect(normalizeFogBrush({ points: [1.234, 2, 1.234, 2, 3, Number.NaN, 4, 5], r: 99, reveal: true })).toEqual(brush([1.23, 2, 4, 5], SCENE_LIMITS.brushRadius.max))
    expect(normalizeFogBrush({ points: [1, 2], r: 0.1, reveal: false })).toEqual(brush([1, 2], SCENE_LIMITS.brushRadius.min, false))
    expect(normalizeFogBrush({ points: [], r: 1, reveal: true })).toBeNull()
    const many = Array.from({ length: SCENE_LIMITS.brushPoints * 2 + 10 }, (_, i) => i)
    expect(normalizeFogBrush({ points: many, r: 1, reveal: true })!.points).toHaveLength(SCENE_LIMITS.brushPoints * 2)
  })

  it('a caixa da pincelada inclui o raio', () => {
    expect(fogBounds(brush([2, 2, 6, 3], 1))).toEqual({ x: 1, y: 1, w: 6, h: 3 })
  })

  it('pincelada entra na lista; um retângulo revelado por cima a substitui', () => {
    let shapes = pushFogShape([], brush([2, 2, 4, 2]))!
    expect(shapes).toEqual([brush([2, 2, 4, 2])])
    shapes = pushFogShape(shapes, reveal(0, 0, 10, 10))!
    expect(shapes).toEqual([reveal(0, 0, 10, 10)])
    // Cobrir com o pincel sem nada revelado: nada muda
    expect(pushFogShape([], brush([1, 1], 1, false))).toEqual([])
  })

  it('limite de pontos somados na cena', () => {
    const big = brush(Array.from({ length: SCENE_LIMITS.brushPoints * 2 }, (_, i) => i))
    const full = Array.from({ length: SCENE_LIMITS.brushTotal / SCENE_LIMITS.brushPoints }, () => big)
    expect(brushPointCount(full)).toBe(SCENE_LIMITS.brushTotal)
    expect(pushFogShape(full, brush([0, 0]), 999)).toBeNull()
  })

  it('readFog lê pinceladas e descarta as vazias', () => {
    expect(readFog([brush([1, 1], 2), { shape: 'brush', points: 'x', r: 1 }, { shape: 'brush', points: [1, 1] }])).toEqual([brush([1, 1], 2), brush([1, 1], SCENE_LIMITS.brushRadius.min)])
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
    expect(sceneDeleteError(3, 3)).toMatch(/cena principal/)
    expect(sceneDeleteError(4, 3)).toBeNull()
  })

  it('nome da próxima cena', () => {
    expect(nextSceneName(['Cena 1'])).toBe('Cena 2')
    expect(nextSceneName(['Taverna', 'Cena 3'])).toBe('Cena 4')
    expect(nextSceneName([])).toBe('Cena 1')
  })
})

describe('quem vê cada cena', () => {
  // Cena principal = 1. Ana (10) sem escolha (principal), Bruno (20) na 2, Caio (30) na 1 escolhida.
  const players = [
    { userId: 10, sceneId: null },
    { userId: 20, sceneId: 2 },
    { userId: 30, sceneId: 1 },
  ]

  it('sem escolha, o jogador fica na principal', () => {
    expect(playersIn(players, 1, 1)).toEqual([10, 30])
    expect(playersIn(players, 1, 2)).toEqual([20])
    expect(playersIn(players, 1, 3)).toEqual([])
  })

  it('aviso para a sala toda só quando todos os jogadores estão na cena', () => {
    expect(sceneAudience(players, 1, 1)).toEqual({ players: [10, 30] })
    expect(sceneAudience(players.slice(0, 1), 1, 1)).toBe('all')
    expect(sceneAudience([], 1, 5)).toBe('all')
  })

  it('o Mestre recebe tudo; o jogador, só a cena dele', () => {
    const audience = sceneAudience(players, 1, 2)
    expect(audienceIncludes(audience, { userId: 20, isMaster: false })).toBe(true)
    expect(audienceIncludes(audience, { userId: 10, isMaster: false })).toBe(false)
    expect(audienceIncludes(audience, { userId: 99, isMaster: true })).toBe(true)
  })

  it('cena sem jogadores está só em preparo (os avisos da batalha não vão para o chat)', () => {
    expect(audienceHasPlayers(sceneAudience(players, 1, 3), 3)).toBe(false)
    expect(audienceHasPlayers(sceneAudience(players, 1, 2), 3)).toBe(true)
    expect(audienceHasPlayers('all', 0)).toBe(false)
  })

  it('levar para a principal grava "sem escolha" (segue a principal se ela mudar)', () => {
    expect(storedPlace(1, 1)).toBeNull()
    expect(storedPlace(2, 1)).toBe(2)
  })
})
