import { describe, expect, it } from 'vitest'
import { clampHeight, clampPlace, clampSheetHeight, EMPTY_LAYOUT, isCustomLayout, PANEL_LAYOUT, readLayout } from '@/domain/panel-layout'

const screen = { width: 1280, height: 800 }
const panel = { width: 352, height: 400 }

describe('lugar das janelas da mesa', () => {
  it('fica dentro da tela, com folga na borda', () => {
    expect(clampPlace({ x: 100, y: 50 }, panel, screen)).toEqual({ x: 100, y: 50 })
    expect(clampPlace({ x: -50, y: -10 }, panel, screen)).toEqual({ x: 8, y: 8 })
    expect(clampPlace({ x: 5000, y: 5000 }, panel, screen)).toEqual({ x: 1280 - 352 - 8, y: 800 - 400 - 8 })
  })

  it('janela maior que a tela fica presa no alto', () => {
    expect(clampPlace({ x: 10, y: 300 }, { width: 352, height: 900 }, screen).y).toBe(8)
  })
})

describe('altura das janelas', () => {
  it('computador: do mínimo até a borda de baixo', () => {
    expect(clampHeight(50, 100, 800)).toBe(PANEL_LAYOUT.minHeight)
    expect(clampHeight(300, 100, 800)).toBe(300)
    expect(clampHeight(2000, 100, 800)).toBe(800 - 100 - 8)
  })

  it('celular: a gaveta vai até 90% da tela', () => {
    expect(clampSheetHeight(100, 700)).toBe(PANEL_LAYOUT.minHeight)
    expect(clampSheetHeight(400, 700)).toBe(400)
    expect(clampSheetHeight(900, 700)).toBe(630)
  })
})

describe('o que fica salvo', () => {
  it('lê o lugar e as alturas', () => {
    expect(readLayout('{"place":{"x":10.4,"y":20},"height":300,"sheetHeight":null}')).toEqual({
      place: { x: 10, y: 20 },
      height: 300,
      sheetHeight: null,
    })
  })

  it('texto estragado ou valores estranhos voltam ao padrão', () => {
    expect(readLayout(null)).toEqual(EMPTY_LAYOUT)
    expect(readLayout('{oops')).toEqual(EMPTY_LAYOUT)
    expect(readLayout('"oi"')).toEqual(EMPTY_LAYOUT)
    expect(readLayout('{"place":{"x":"a","y":1},"height":-5}')).toEqual(EMPTY_LAYOUT)
  })

  it('sabe se a pessoa mudou algo', () => {
    expect(isCustomLayout(EMPTY_LAYOUT)).toBe(false)
    expect(isCustomLayout({ ...EMPTY_LAYOUT, sheetHeight: 300 })).toBe(true)
  })
})
