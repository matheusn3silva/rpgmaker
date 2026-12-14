// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import BaseSwitch from '@/components/ui/BaseSwitch.vue'
import {
  BACKDROP_STORAGE_KEY,
  GLYPHS,
  GLYPH_KIND_WEIGHTS,
  LEGACY_BACKDROP_STORAGE_KEY,
  MARK_SIZES,
  MAX_FRAME_SECONDS,
  backdropEnabled,
  isMarkGone,
  markAlpha,
  markCount,
  parseRgbTriplet,
  pickGlyph,
  savedBackdropChoice,
  spawnMark,
  stepMark,
  type Mark,
} from '@/domain/backdrop'
import { useBackdropStore } from '@/stores/backdrop.store'

/** Sorteio fixo: sempre o mesmo valor. */
const fixed = (value: number) => () => value
/** Sorteio em sequência (repete a lista). */
const sequence = (values: number[]) => {
  let i = 0
  return () => values[i++ % values.length]!
}

function mark(overrides: Partial<Mark> = {}): Mark {
  return { glyph: 0, x: 100, y: 100, size: 40, rotation: 0, spin: 0, vx: 1, vy: -4, age: 0, life: 10, peak: 1, ...overrides }
}

describe('preferência', () => {
  it('vale o que a pessoa escolheu', () => {
    expect(backdropEnabled('on', true)).toBe(true)
    expect(backdropEnabled('off', false)).toBe(false)
  })

  it('sem escolha, ligado, menos com "reduzir movimento"', () => {
    expect(backdropEnabled(null, false)).toBe(true)
    expect(backdropEnabled(null, true)).toBe(false)
  })

  it('lê a chave nova e, sem ela, a das brasas (2.2.0)', () => {
    const store: Record<string, string> = { [LEGACY_BACKDROP_STORAGE_KEY]: 'off' }
    const read = (key: string) => store[key] ?? null
    expect(savedBackdropChoice(read)).toBe('off')
    store[BACKDROP_STORAGE_KEY] = 'on'
    expect(savedBackdropChoice(read)).toBe('on')
    expect(savedBackdropChoice(() => null)).toBeNull()
  })
})

describe('desenhos', () => {
  it('tem runas, dados e mapas, cada um com nome único', () => {
    const kinds = new Set(GLYPHS.map((g) => g.kind))
    expect([...kinds].sort()).toEqual(['die', 'map', 'rune'])
    expect(new Set(GLYPHS.map((g) => g.id)).size).toBe(GLYPHS.length)
    expect(GLYPHS.filter((g) => g.kind === 'die').map((g) => g.id)).toEqual(['d20', 'd8', 'd6'])
  })

  it('os traços são caminhos SVG na caixa de 24 × 24', () => {
    for (const glyph of GLYPHS) {
      for (const d of [...glyph.paths, ...(glyph.dashed ?? [])]) {
        expect(d, glyph.id).toMatch(/^M[\d.\sMLHVCSAZ-]+$/)
        const numbers = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
        // Os números de arco (raio, bandeiras) também ficam dentro da caixa
        for (const n of numbers) expect(n, glyph.id).toBeLessThanOrEqual(24)
      }
      for (const [x, y] of glyph.dots ?? []) {
        expect(x).toBeGreaterThan(0)
        expect(y).toBeLessThan(24)
      }
    }
  })

  it('os pesos dos tipos somam 1', () => {
    expect(Object.values(GLYPH_KIND_WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1)
  })

  it('sorteia o tipo pelo peso e um desenho dele', () => {
    expect(GLYPHS[pickGlyph(sequence([0.1, 0]))]!.kind).toBe('rune')
    expect(GLYPHS[pickGlyph(sequence([0.6, 0]))]!.kind).toBe('die')
    expect(GLYPHS[pickGlyph(sequence([0.95, 0.99]))]!.kind).toBe('map')
    expect(GLYPHS[pickGlyph(sequence([0.95, 0.99]))]!.id).toBe('compass')
    expect(GLYPHS[pickGlyph(fixed(0.999999))]!.kind).toBe('map')
  })
})

describe('markCount', () => {
  it('cresce com a área, entre 6 e 18', () => {
    expect(markCount(390, 844)).toBe(6)
    expect(markCount(1144, 820)).toBe(13)
    expect(markCount(3840, 2160)).toBe(18)
  })

  it('sem área, nenhum', () => {
    expect(markCount(0, 800)).toBe(0)
    expect(markCount(800, -1)).toBe(0)
  })
})

describe('spawnMark', () => {
  it('nasce inteiro dentro da área, no tamanho do tipo, apagado', () => {
    for (const r of [0, 0.3, 0.7, 0.999]) {
      const m = spawnMark(800, 600, fixed(r))
      const [min, max] = MARK_SIZES[GLYPHS[m.glyph]!.kind]
      expect(m.size).toBeGreaterThanOrEqual(min)
      expect(m.size).toBeLessThanOrEqual(max)
      expect(m.x - m.size / 2).toBeGreaterThanOrEqual(0)
      expect(m.x + m.size / 2).toBeLessThanOrEqual(800)
      expect(m.y - m.size / 2).toBeGreaterThanOrEqual(0)
      expect(m.y + m.size / 2).toBeLessThanOrEqual(600)
      expect(m.age).toBe(0)
      expect(markAlpha(m)).toBe(0)
    }
  })

  it('procura um lugar longe dos outros desenhos', () => {
    const other = mark({ x: 400, y: 300, size: 50 })
    // 1º lugar sorteado cai em cima do outro; o 2º fica longe
    const m = spawnMark(800, 600, sequence([0.1, 0, 0.5, 0.5, 0.05, 0.05, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]), [other])
    expect(Math.hypot(m.x - other.x, m.y - other.y)).toBeGreaterThan(50)
  })

  it('só os dados giram; as runas ficam quase retas', () => {
    const rune = spawnMark(800, 600, sequence([0.1, 0, 0.5, 0.5, 0.5, 0.99, 0.99]))
    expect(GLYPHS[rune.glyph]!.kind).toBe('rune')
    expect(rune.spin).toBe(0)
    expect(Math.abs(rune.rotation)).toBeLessThanOrEqual(0.15)
    const die = spawnMark(800, 600, sequence([0.6, 0, 0.5, 0.5, 0.5, 0.5, 0.99]))
    expect(GLYPHS[die.glyph]!.kind).toBe('die')
    expect(die.spin).not.toBe(0)
  })

  it('espalhado: já numa idade qualquer', () => {
    const m = spawnMark(800, 600, fixed(0.5), [], true)
    expect(m.age).toBeCloseTo(m.life / 2)
  })
})

describe('stepMark', () => {
  it('deriva devagar e envelhece', () => {
    const m = mark({ spin: 0.1 })
    stepMark(m, 0.03)
    expect(m.age).toBeCloseTo(0.03)
    expect(m.x).toBeCloseTo(100.03)
    expect(m.y).toBeCloseTo(100 - 0.12)
    expect(m.rotation).toBeCloseTo(0.003)
  })

  it('depois de uma pausa (aba escondida), não dá um salto', () => {
    const m = mark()
    stepMark(m, 5)
    expect(m.age).toBeCloseTo(MAX_FRAME_SECONDS)
  })

  it('tempo negativo não volta', () => {
    const m = mark()
    stepMark(m, -1)
    expect(m.age).toBe(0)
  })
})

describe('markAlpha', () => {
  it('aparece, fica no auge e some', () => {
    expect(markAlpha(mark({ age: 0 }))).toBe(0)
    expect(markAlpha(mark({ age: 1 }))).toBeGreaterThan(0)
    expect(markAlpha(mark({ age: 1 }))).toBeLessThan(markAlpha(mark({ age: 2.5 })))
    expect(markAlpha(mark({ age: 5 }))).toBe(1)
    expect(markAlpha(mark({ age: 9 }))).toBeLessThan(markAlpha(mark({ age: 7 })))
    expect(markAlpha(mark({ age: 10 }))).toBe(0)
  })

  it('o auge segue o brilho do desenho e fica entre 0 e 1', () => {
    expect(markAlpha(mark({ age: 5, peak: 0.6 }))).toBeCloseTo(0.6)
    for (let age = 0; age <= 10; age += 0.41) {
      const a = markAlpha(mark({ age }))
      expect(a).toBeGreaterThanOrEqual(0)
      expect(a).toBeLessThanOrEqual(1)
    }
  })

  it('sem vida, apagado; ao fim da vida, sumiu', () => {
    expect(markAlpha(mark({ life: 0 }))).toBe(0)
    expect(isMarkGone(mark({ age: 9.9 }))).toBe(false)
    expect(isMarkGone(mark({ age: 10 }))).toBe(true)
  })
})

describe('parseRgbTriplet', () => {
  it('lê "r g b" (com ou sem vírgulas)', () => {
    expect(parseRgbTriplet(' 245 185 66 ')).toEqual([245, 185, 66])
    expect(parseRgbTriplet('1, 2, 3')).toEqual([1, 2, 3])
  })

  it('recusa o que não é cor', () => {
    expect(parseRgbTriplet('')).toBeNull()
    expect(parseRgbTriplet('#fb923c')).toBeNull()
    expect(parseRgbTriplet('300 0 0')).toBeNull()
    expect(parseRgbTriplet('1 2')).toBeNull()
    expect(parseRgbTriplet('1.5 2 3')).toBeNull()
  })
})

/** Simula o "reduzir movimento" do aparelho. */
function reducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
}

describe('useBackdropStore', () => {
  beforeEach(() => setActivePinia(createPinia()))
  afterEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  it('começa ligado e guarda a escolha no aparelho', () => {
    reducedMotion(false)
    const store = useBackdropStore()
    expect(store.enabled).toBe(true)
    store.set(false)
    expect(store.enabled).toBe(false)
    expect(localStorage.getItem(BACKDROP_STORAGE_KEY)).toBe('off')
  })

  it('com "reduzir movimento", começa desligado', () => {
    reducedMotion(true)
    expect(useBackdropStore().enabled).toBe(false)
  })

  it('a escolha salva vence o aparelho, inclusive a da versão com brasas', () => {
    reducedMotion(true)
    localStorage.setItem(LEGACY_BACKDROP_STORAGE_KEY, 'on')
    expect(useBackdropStore().enabled).toBe(true)
  })
})

describe('BaseSwitch', () => {
  it('mostra o nome e a explicação e avisa a troca', async () => {
    const wrapper = mount(BaseSwitch, { props: { modelValue: true, label: 'Fundo animado', hint: 'Runas e dados.', testid: 'sw' } })
    const button = wrapper.get('[data-testid="sw"]')
    expect(button.attributes('role')).toBe('switch')
    expect(button.attributes('aria-checked')).toBe('true')
    expect(wrapper.text()).toContain('Fundo animado')
    expect(wrapper.text()).toContain('Runas e dados.')
    await button.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('sem explicação, sem aria-describedby', () => {
    const wrapper = mount(BaseSwitch, { props: { modelValue: false, label: 'X' } })
    expect(wrapper.get('[role="switch"]').attributes('aria-describedby')).toBeUndefined()
  })
})
