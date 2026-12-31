import { describe, expect, it } from 'vitest'
import {
  arrowStep,
  resizeHandlePx,
  canControlToken,
  hpVisible,
  cellAt,
  centerOn,
  clampResource,
  fitTokens,
  hpTone,
  isOccupied,
  keepOnScreen,
  overlaps,
  tokenSize,
  TOKEN_SIZE,
  sizeFromCorner,
  nextCreatureName,
  panBy,
  patchToken,
  resourcePercent,
  screenToWorld,
  upsertById,
  visibleCells,
  withoutIds,
  worldToScreen,
  zoomAt,
  zoomStep,
  ZOOM,
  type Camera,
} from '@/domain/board'

const camera: Camera = { x: -2, y: 3, scale: 50 }

describe('câmera', () => {
  it('converte tela ↔ tabuleiro (ida e volta)', () => {
    expect(screenToWorld(camera, 100, 25)).toEqual({ x: 0, y: 3.5 })
    expect(worldToScreen(camera, 0, 3.5)).toEqual({ x: 100, y: 25 })
  })

  it('casa de um ponto, inclusive negativo', () => {
    expect(cellAt({ x: 2.9, y: 0.1 })).toEqual({ x: 2, y: 0 })
    expect(cellAt({ x: -0.2, y: -1 })).toEqual({ x: -1, y: -1 })
  })

  it('arrastar a tela anda no sentido contrário do tabuleiro', () => {
    expect(panBy(camera, 100, -50)).toEqual({ x: -4, y: 4, scale: 50 })
  })

  it('zoom mantém parado o ponto sob o cursor', () => {
    const before = screenToWorld(camera, 120, 80)
    const zoomed = zoomAt(camera, 2, 120, 80)
    expect(zoomed.scale).toBe(100)
    const after = screenToWorld(zoomed, 120, 80)
    expect(after.x).toBeCloseTo(before.x)
    expect(after.y).toBeCloseTo(before.y)
  })

  it('zoom respeita os limites', () => {
    expect(zoomAt(camera, 100, 0, 0).scale).toBe(ZOOM.max)
    expect(zoomAt(camera, 0.001, 0, 0).scale).toBe(ZOOM.min)
    expect(zoomStep(camera, 1, 400, 300).scale).toBeCloseTo(50 * ZOOM.step)
  })

  it('centraliza uma casa no meio da tela', () => {
    const centered = centerOn({ x: 4, y: 4 }, camera, 500, 300)
    expect(worldToScreen(centered, 4.5, 4.5)).toEqual({ x: 250, y: 150 })
  })

  it('enquadra as peças sem passar do zoom padrão; sem peças, mostra a casa 0,0', () => {
    const fit = fitTokens([{ x: 0, y: 0 }, { x: 40, y: 0 }], 800, 600)
    expect(fit.scale).toBeLessThan(ZOOM.default)
    expect(fitTokens([{ x: 1, y: 1 }], 800, 600).scale).toBe(ZOOM.default)
    // Uma peça 2×2 em (0, 0): o meio dela (casa 1, 1) fica no meio da tela
    expect(screenToWorld(fitTokens([{ x: 0, y: 0, size: 2 }], 800, 600), 400, 300)).toEqual({ x: 1, y: 1 })
    const empty = fitTokens([], 800, 600)
    expect(worldToScreen(empty, 0.5, 0.5)).toEqual({ x: 400, y: 300 })
  })

  it('casas visíveis cobrem a tela inteira', () => {
    expect(visibleCells({ x: -1.5, y: 2, scale: 10 }, 100, 50)).toEqual({ x0: -2, y0: 2, x1: 9, y1: 7 })
  })
})

describe('peças', () => {
  const tokens = [
    { id: 1, x: 1, y: 1, hp: 5 },
    { id: 2, x: 3, y: 1, hp: 8 },
  ]

  it('casa ocupada ignora a própria peça', () => {
    expect(isOccupied({ x: 1, y: 1 }, tokens)).toBe(true)
    expect(isOccupied({ x: 1, y: 1 }, tokens, 1)).toBe(false)
  })

  it('setas do teclado', () => {
    expect(arrowStep('ArrowUp')).toEqual({ x: 0, y: -1 })
    expect(arrowStep('Enter')).toBeNull()
  })

  it('Mestre controla todas; Jogador só as suas', () => {
    expect(canControlToken('MESTRE', { ownerId: 9 }, 1)).toBe(true)
    expect(canControlToken('JOGADOR', { ownerId: 1 }, 1)).toBe(true)
    expect(canControlToken('JOGADOR', { ownerId: 9 }, 1)).toBe(false)
  })

  it('Vida: quem controla vê sempre; os outros só a de personagens de jogador', () => {
    const pc = { maxHp: 10, character: { id: 1 } } as Parameters<typeof hpVisible>[0]
    // NPC do Mestre: peça sem ficha de personagem, como as criaturas
    const npc = { maxHp: 10, character: null }
    const creature = { maxHp: 10, character: null }
    expect(hpVisible(pc, false)).toBe(true)
    expect(hpVisible(npc, false)).toBe(false)
    expect(hpVisible(creature, false)).toBe(false)
    expect(hpVisible(npc, true)).toBe(true)
    expect(hpVisible(creature, true)).toBe(true)
    expect(hpVisible({ ...pc, maxHp: 0 }, true)).toBe(false)
  })

  it('atualiza, adiciona e remove sem mexer na lista original', () => {
    expect(patchToken(tokens, 2, { hp: 1 })[1]).toMatchObject({ id: 2, hp: 1, x: 3 })
    expect(upsertById(tokens, { id: 3, x: 0, y: 0, hp: 1 })).toHaveLength(3)
    expect(upsertById(tokens, { id: 1, x: 9, y: 9, hp: 1 })[0]).toMatchObject({ x: 9 })
    expect(withoutIds(tokens, [1])).toEqual([tokens[1]])
    expect(tokens).toHaveLength(2)
  })
})

describe('Vida e Centelha', () => {
  it('porcentagem da barra', () => {
    expect(resourcePercent(5, 20)).toBe(25)
    expect(resourcePercent(30, 20)).toBe(100)
    expect(resourcePercent(3, 0)).toBe(0)
  })

  it('cor da barra pela Vida que sobra', () => {
    expect(hpTone(20, 20)).toBe('ok')
    expect(hpTone(10, 20)).toBe('hurt')
    expect(hpTone(5, 20)).toBe('critical')
  })

  it('valor digitado fica entre 0 e o máximo', () => {
    expect(clampResource(-4, 20)).toBe(0)
    expect(clampResource(22, 20)).toBe(20)
    expect(clampResource(Number.NaN, 20)).toBe(0)
  })
})

describe('nextCreatureName', () => {
  const creature = (name: string) => ({ name, character: null })

  it('nome livre fica como está', () => {
    expect(nextCreatureName('Lobo', [creature('Goblin')])).toBe('Lobo')
  })

  it('repetido ganha número', () => {
    expect(nextCreatureName('Lobo', [creature('Lobo')])).toBe('Lobo 2')
    expect(nextCreatureName('lobo', [creature('Lobo'), creature('Lobo 2')])).toBe('lobo 3')
  })

  it('duplicar "Lobo 2" gera o próximo número', () => {
    expect(nextCreatureName('Lobo 2', [creature('Lobo'), creature('Lobo 2')])).toBe('Lobo 3')
  })

  it('personagens com o mesmo nome não contam', () => {
    expect(nextCreatureName('Iris', [{ name: 'Iris', character: { id: 1 } }])).toBe('Iris')
  })
})

describe('peças grandes (tamanho N = N×N casas, igual ao servidor)', () => {
  it('tamanho de 1 a 5; o que vier estranho vira 1', () => {
    expect(tokenSize(3)).toBe(3)
    expect(tokenSize(8)).toBe(TOKEN_SIZE.max)
    expect(tokenSize(0)).toBe(1)
    expect(tokenSize(undefined)).toBe(1)
  })

  it('a área inteira da peça grande conta como ocupada', () => {
    const tokens = [{ id: 1, x: 0, y: 0, size: 3 }]
    expect(isOccupied({ x: 2, y: 2 }, tokens)).toBe(true)
    expect(isOccupied({ x: 3, y: 0 }, tokens)).toBe(false)
    expect(isOccupied({ x: 2, y: 2, size: 2 }, tokens)).toBe(true)
    expect(isOccupied({ x: 0, y: 0, size: 3 }, tokens, 1)).toBe(false)
  })

  it('a alça do canto: o lado segue o ponto arrastado (o maior eixo), de 1 a 5', () => {
    const origin = { x: 2, y: 3 }
    expect(sizeFromCorner(origin, { x: 3.2, y: 4.1 })).toBe(1)
    expect(sizeFromCorner(origin, { x: 4.6, y: 3.5 })).toBe(3)
    expect(sizeFromCorner(origin, { x: 2.5, y: 6 })).toBe(3)
    expect(sizeFromCorner(origin, { x: 0, y: 0 })).toBe(1)
    expect(sizeFromCorner(origin, { x: 40, y: 40 })).toBe(TOKEN_SIZE.max)
  })

  it('overlaps compara os dois lados', () => {
    expect(overlaps({ x: 0, y: 0, size: 2 }, { x: -1, y: -1, size: 2 })).toBe(true)
    expect(overlaps({ x: 0, y: 0, size: 2 }, { x: 2, y: 0 })).toBe(false)
  })

  it('centralizar mira o meio da peça grande', () => {
    const camera: Camera = { x: 0, y: 0, scale: 50 }
    const big = centerOn({ x: 4, y: 4, size: 2 }, camera, 500, 300)
    const small = centerOn({ x: 4, y: 4 }, camera, 500, 300)
    expect(big.x - small.x).toBeCloseTo(0.5)
    expect(big.y - small.y).toBeCloseTo(0.5)
  })
})

describe('alça de tamanho da peça', () => {
  it('acompanha a peça na tela, entre 8 e 18 px (não fica maior que a peça com pouco zoom)', () => {
    expect(resizeHandlePx(20)).toBe(8)
    expect(resizeHandlePx(40)).toBe(12)
    expect(resizeHandlePx(56)).toBe(17)
    expect(resizeHandlePx(300)).toBe(18)
  })
})

describe('mapa que muda de lugar na tela', () => {
  it('o painel da esquerda abriu (o mapa andou para a direita): o que estava à vista fica parado', () => {
    const camera: Camera = { x: 2, y: -1, scale: 50 }
    const moved = keepOnScreen(camera, 320, 0)
    expect(moved).toEqual({ x: 2 + 320 / 50, y: -1, scale: 50 })
    // A casa que estava a 400 px do canto da tela continua no mesmo lugar da tela
    const before = worldToScreen(camera, 10, 0).x
    const after = worldToScreen(moved, 10, 0).x + 320
    expect(after).toBeCloseTo(before)
  })

  it('fechou (andou de volta): volta à câmera de antes', () => {
    const camera: Camera = { x: 0, y: 0, scale: 40 }
    expect(keepOnScreen(keepOnScreen(camera, 300, 0), -300, 0)).toEqual(camera)
  })
})
