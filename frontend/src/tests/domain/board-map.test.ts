import { describe, expect, it } from 'vitest'
import {
  initialPlacement,
  MAP_IMAGE,
  MAP_LIMITS,
  mapFileError,
  normalizePlacement,
  patchScene,
  resizeAround,
  resizeStep,
  snapToCells,
} from '@/domain/board-map'

describe('mapFileError', () => {
  it('aceita JPG, PNG e WebP até 5MB', () => {
    expect(mapFileError({ type: 'image/png', size: 1000 })).toBeNull()
    expect(mapFileError({ type: 'image/webp', size: MAP_IMAGE.maxBytes })).toBeNull()
  })

  it('recusa outros formatos e arquivos grandes demais', () => {
    expect(mapFileError({ type: 'image/gif', size: 10 })).toMatch(/Formato/)
    expect(mapFileError({ type: 'image/jpeg', size: MAP_IMAGE.maxBytes + 1 })).toMatch(/5MB/)
  })
})

describe('normalizePlacement (igual ao servidor)', () => {
  it('muda só o que veio, arredonda e respeita os limites', () => {
    const current = { x: 1, y: 2, width: 20 }
    expect(normalizePlacement(current, { x: -3.456 })).toEqual({ x: -3.46, y: 2, width: 20 })
    expect(normalizePlacement(current, { width: 0 }).width).toBe(MAP_LIMITS.minWidth)
    expect(normalizePlacement(current, { width: 9999 }).width).toBe(MAP_LIMITS.maxWidth)
    expect(normalizePlacement(current, { y: -0.001 }).y).toBe(0)
    expect(Object.is(normalizePlacement(current, { y: -0.001 }).y, -0)).toBe(false)
  })
})

describe('initialPlacement', () => {
  const camera = { x: 0, y: 0, scale: 50 } // tela de 1000×500 px = 20×10 casas

  it('mapa largo: 80% da largura da tela, centralizado', () => {
    const p = initialPlacement(camera, { width: 1000, height: 500 }, 0.25) // 4:1
    expect(p.width).toBe(16)
    expect(p.x).toBe(2)
    expect(p.y).toBe(3) // centro 5 − altura 4/2
  })

  it('mapa alto: cabe na altura da tela', () => {
    const p = initialPlacement(camera, { width: 1000, height: 500 }, 2) // 1:2
    expect(p.width).toBe(4) // 10 casas de altura ÷ 2 × 0,8
    expect(p).toMatchObject({ x: 8, y: 1 })
  })

  it('sem proporção conhecida, trata como quadrado', () => {
    expect(initialPlacement(camera, { width: 1000, height: 500 }, 0).width).toBe(8)
  })
})

describe('resizeStep', () => {
  it('1 casa nos mapas pequenos, ~10% nos grandes', () => {
    expect(resizeStep(5, 1)).toBe(6)
    expect(resizeStep(5, -1)).toBe(4)
    expect(resizeStep(40, 1)).toBe(44)
    expect(resizeStep(40, -1)).toBe(36)
  })

  it('não passa dos limites', () => {
    expect(resizeStep(1, -1)).toBe(MAP_LIMITS.minWidth)
    expect(resizeStep(MAP_LIMITS.maxWidth, 1)).toBe(MAP_LIMITS.maxWidth)
  })
})

describe('snapToCells', () => {
  it('encaixa o canto na casa inteira mais perto, sem mudar a largura', () => {
    expect(snapToCells({ x: 2.4, y: -3.6, width: 20.5 })).toEqual({ x: 2, y: -4, width: 20.5 })
  })
})

describe('resizeAround', () => {
  it('mantém o centro do mapa no lugar (com o canto encaixado)', () => {
    // 20×10 casas com o canto em (0, 0): centro (10, 5)
    expect(resizeAround({ x: 0, y: 0, width: 20 }, 10, 0.5)).toEqual({ x: 5, y: 3, width: 10 })
    expect(resizeAround({ x: 0, y: 0, width: 20 }, 16, 0.5)).toEqual({ x: 2, y: 1, width: 16 })
  })
})

describe('patchScene', () => {
  const scene = { background: { url: 'u', x: 0, y: 0, width: 20 }, showGrid: true }

  it('ajusta posição/tamanho e a grade', () => {
    expect(patchScene(scene, { x: 1.234, showGrid: false })).toEqual({ background: { url: 'u', x: 1.23, y: 0, width: 20 }, showGrid: false })
  })

  it('sem mapa, só a grade muda', () => {
    expect(patchScene({ background: null, showGrid: true }, { x: 3, showGrid: false })).toEqual({ background: null, showGrid: false })
  })
})
