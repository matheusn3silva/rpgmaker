import { describe, expect, it } from 'vitest'
import {
  clampDockWidth,
  clampSheetHeight,
  defaultDockWidth,
  DOCK_WIDTH,
  dockWidthKey,
  EMPTY_LAYOUT,
  PANEL_LAYOUT,
  readDockWidth,
  readLayout,
} from '@/domain/panel-layout'

describe('altura da gaveta do celular', () => {
  it('vai do mínimo até 90% da tela', () => {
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
})

describe('largura dos painéis encaixados (gaveta e chat)', () => {
  it('a inicial acompanha a tela: gaveta de 320 a 380 px, chat de 300 a 350 px', () => {
    expect(defaultDockWidth('left', 1024)).toBe(320)
    expect(defaultDockWidth('left', 1366)).toBe(352)
    expect(defaultDockWidth('left', 1920)).toBe(380)
    expect(defaultDockWidth('right', 1024)).toBe(300)
    expect(defaultDockWidth('right', 1280)).toBe(320)
    expect(defaultDockWidth('right', 1600)).toBe(350)
  })

  it('fica entre o mínimo e o máximo de cada lado', () => {
    expect(clampDockWidth(100, 'left', 1920)).toBe(DOCK_WIDTH.left.min)
    expect(clampDockWidth(900, 'left', 1920)).toBe(DOCK_WIDTH.left.max)
    expect(clampDockWidth(900, 'right', 1920)).toBe(DOCK_WIDTH.right.max)
    expect(clampDockWidth(400.4, 'right', 1920)).toBe(400)
  })

  it('não deixa o mapa mais estreito que o mínimo (mas nunca abaixo do mínimo do painel)', () => {
    expect(clampDockWidth(560, 'left', 800)).toBe(800 - DOCK_WIDTH.minMap)
    expect(clampDockWidth(560, 'left', 500)).toBe(DOCK_WIDTH.left.min)
  })

  it('lê a largura salva; o que estiver estragado volta ao padrão', () => {
    expect(readDockWidth('420')).toBe(420)
    expect(readDockWidth('abc')).toBeNull()
    expect(readDockWidth('-5')).toBeNull()
    expect(readDockWidth(null)).toBeNull()
    expect(dockWidthKey('right')).toBe('rpgmaker.table.width.right')
  })
})
