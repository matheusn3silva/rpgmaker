import { describe, expect, it } from 'vitest'
import {
  allIn3D,
  bounceHeight,
  DICE3D_FACES,
  DICE3D_LABELS,
  dice3DBounds,
  dice3DEnabled,
  dice3DLayout,
  dice3DSettleMs,
  DICE3D_STAGGER_MS,
  DICE3D_THROW_MS,
  easeOutCubic,
  MAX_DICE3D,
  toDice3D,
  underlined,
  type Dice3DKind,
} from '@/domain/dice-3d'

describe('faces dos dados 3D', () => {
  it.each(Object.keys(DICE3D_FACES) as Dice3DKind[])('o %s tem um número por face', (kind) => {
    expect(DICE3D_LABELS[kind]).toHaveLength(DICE3D_FACES[kind])
    expect(new Set(DICE3D_LABELS[kind]).size).toBe(DICE3D_FACES[kind])
  })

  it('o d100 usa dezenas de 00 a 90 e unidades de 0 a 9', () => {
    expect(DICE3D_LABELS.d10t[0]).toBe('00')
    expect(DICE3D_LABELS.d10t[9]).toBe('90')
    expect(DICE3D_LABELS.d10u[0]).toBe('0')
    expect(DICE3D_LABELS.d10u[9]).toBe('9')
  })

  it('sublinha 6 e 9, menos no d6', () => {
    expect(underlined('d20', '6')).toBe(true)
    expect(underlined('d12', '9')).toBe(true)
    expect(underlined('d10u', '6')).toBe(true)
    expect(underlined('d6', '6')).toBe(false)
    expect(underlined('d20', '16')).toBe(false)
  })
})

describe('toDice3D', () => {
  it('usa a face sorteada e apaga o dado que não conta', () => {
    expect(
      toDice3D([
        { sides: 20, value: 15, kept: true },
        { sides: 20, value: 3, kept: false },
        { sides: 4, value: 4, kept: true },
      ]),
    ).toEqual([
      { kind: 'd20', face: 14, dropped: false },
      { kind: 'd20', face: 2, dropped: true },
      { kind: 'd4', face: 3, dropped: false },
    ])
  })

  it('o d100 vira dois d10 (dezenas e unidades)', () => {
    expect(toDice3D([{ sides: 100, value: 83, kept: true }])).toEqual([
      { kind: 'd10t', face: 8, dropped: false },
      { kind: 'd10u', face: 3, dropped: false },
    ])
    // 100 = "00" + "0"
    expect(toDice3D([{ sides: 100, value: 100, kept: true }]).map((d) => d.face)).toEqual([0, 0])
    expect(toDice3D([{ sides: 100, value: 5, kept: true }]).map((d) => d.face)).toEqual([0, 5])
  })

  it('pula os dados fora do comum (d3, d7…)', () => {
    expect(toDice3D([{ sides: 3, value: 2, kept: true }, { sides: 6, value: 1, kept: true }])).toEqual([{ kind: 'd6', face: 0, dropped: false }])
  })

  it(`para em ${MAX_DICE3D} dados, sem cortar o d100 no meio`, () => {
    const many = Array.from({ length: 20 }, () => ({ sides: 6, value: 2, kept: true }))
    expect(toDice3D(many)).toHaveLength(MAX_DICE3D)
    const almost = [...Array.from({ length: MAX_DICE3D - 1 }, () => ({ sides: 6, value: 2, kept: true })), { sides: 100, value: 50, kept: true }]
    expect(toDice3D(almost)).toHaveLength(MAX_DICE3D - 1)
  })
})

describe('allIn3D', () => {
  it('todos os dados comuns cabem', () => {
    expect(allIn3D([{ sides: 20, value: 1, kept: true }, { sides: 100, value: 40, kept: true }])).toBe(true)
  })

  it('um dado fora do comum ou dados demais ficam no cartão', () => {
    expect(allIn3D([{ sides: 20, value: 1, kept: true }, { sides: 3, value: 2, kept: true }])).toBe(false)
    expect(allIn3D(Array.from({ length: MAX_DICE3D + 1 }, () => ({ sides: 6, value: 1, kept: true })))).toBe(false)
  })
})

describe('onde os dados param', () => {
  it('um dado fica no meio', () => {
    expect(dice3DLayout(1)).toEqual([{ x: 0, y: 0 }])
  })

  it('fileiras de até 6, centradas', () => {
    const spots = dice3DLayout(8)
    expect(spots).toHaveLength(8)
    const xs = spots.slice(0, 6).map((s) => s.x)
    expect(xs[0]).toBeCloseTo(-xs[5]!)
    expect(spots[6]!.x).toBeCloseTo(-spots[7]!.x)
    expect(spots[0]!.y).toBeGreaterThan(spots[6]!.y)
    expect(spots[0]!.y).toBeCloseTo(-spots[6]!.y)
  })

  it('a área cresce com os dados', () => {
    expect(dice3DBounds(1)).toEqual({ width: 2, height: 2 })
    expect(dice3DBounds(6).width).toBeGreaterThan(dice3DBounds(2).width)
    expect(dice3DBounds(7).height).toBeGreaterThan(dice3DBounds(6).height)
  })
})

describe('movimento', () => {
  it('o último dado para depois dos outros', () => {
    expect(dice3DSettleMs(1)).toBe(DICE3D_THROW_MS)
    expect(dice3DSettleMs(3)).toBe(DICE3D_THROW_MS + 2 * DICE3D_STAGGER_MS)
    expect(dice3DSettleMs(0)).toBe(DICE3D_THROW_MS)
  })

  it('desacelera e termina parado', () => {
    expect(easeOutCubic(0)).toBe(0)
    expect(easeOutCubic(1)).toBe(1)
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5)
    expect(easeOutCubic(2)).toBe(1)
  })

  it('quica cada vez mais baixo e acaba no chão', () => {
    expect(bounceHeight(0)).toBeCloseTo(0)
    const first = bounceHeight(0.225)
    const second = bounceHeight(0.6)
    const third = bounceHeight(0.825)
    expect(first).toBeGreaterThan(second)
    expect(second).toBeGreaterThan(third)
    expect(third).toBeGreaterThan(0)
    expect(bounceHeight(0.95)).toBe(0)
    expect(bounceHeight(1)).toBe(0)
  })
})

describe('preferência "Dados 3D"', () => {
  it('vale o que a pessoa escolheu', () => {
    expect(dice3DEnabled('on', true)).toBe(true)
    expect(dice3DEnabled('off', false)).toBe(false)
  })

  it('sem escolha: ligado, menos com "reduzir movimento"', () => {
    expect(dice3DEnabled(null, false)).toBe(true)
    expect(dice3DEnabled(null, true)).toBe(false)
    expect(dice3DEnabled('qualquer', false)).toBe(true)
  })
})
