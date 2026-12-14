// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import BaseSwitch from '@/components/ui/BaseSwitch.vue'
import {
  EMBERS_STORAGE_KEY,
  MAX_FRAME_SECONDS,
  emberAlpha,
  emberCount,
  emberDrawX,
  embersEnabled,
  isEmberGone,
  parseRgbTriplet,
  spawnEmber,
  stepEmber,
  type Ember,
} from '@/domain/embers'
import { useEmbersStore } from '@/stores/embers.store'

/** Sorteio fixo: sempre o mesmo valor. */
const fixed = (value: number) => () => value

function ember(overrides: Partial<Ember> = {}): Ember {
  return { x: 100, y: 500, radius: 2, speed: 40, drift: 0, swayAmp: 10, swayFreq: 0.25, phase: 0, age: 0, life: 10, ...overrides }
}

describe('embersEnabled', () => {
  it('vale o que a pessoa escolheu', () => {
    expect(embersEnabled('on', true)).toBe(true)
    expect(embersEnabled('off', false)).toBe(false)
  })

  it('sem escolha, ligado, menos com "reduzir movimento"', () => {
    expect(embersEnabled(null, false)).toBe(true)
    expect(embersEnabled(null, true)).toBe(false)
    expect(embersEnabled('qualquer', true)).toBe(false)
  })
})

describe('emberCount', () => {
  it('cresce com a área, entre 10 e 48', () => {
    expect(emberCount(390, 844)).toBe(12)
    expect(emberCount(1144, 820)).toBe(34)
    expect(emberCount(200, 200)).toBe(10)
    expect(emberCount(3840, 2160)).toBe(48)
  })

  it('sem área, nenhuma', () => {
    expect(emberCount(0, 800)).toBe(0)
    expect(emberCount(800, -1)).toBe(0)
  })
})

describe('spawnEmber', () => {
  it('nasce na parte de baixo da área, dentro da largura, com a vida inteira pela frente', () => {
    const e = spawnEmber(1000, 600, fixed(0.5))
    expect(e.x).toBe(500)
    expect(e.y).toBeCloseTo(600 * 0.725)
    expect(e.age).toBe(0)
    expect(e.life).toBe(12)
    expect(e.speed).toBe(34)
  })

  it('nasce entre um terço da altura e um pouco abaixo do fim', () => {
    expect(spawnEmber(1000, 600, fixed(0)).y).toBeCloseTo(210)
    expect(spawnEmber(1000, 600, fixed(0.999999)).y).toBeCloseTo(660, 0)
  })

  it('espalhada: já no meio da vida, mais acima', () => {
    const e = spawnEmber(1000, 600, fixed(0.5), true)
    expect(e.age).toBe(6)
    expect(e.y).toBeCloseTo(600 * 0.725 - 34 * 6)
  })

  it('os limites do sorteio', () => {
    const low = spawnEmber(1000, 600, fixed(0))
    const high = spawnEmber(1000, 600, fixed(0.999999))
    expect(low.radius).toBe(1)
    expect(high.radius).toBeLessThan(3.2)
    expect(low.speed).toBe(18)
    expect(high.speed).toBeLessThan(50)
    expect(low.life).toBe(8)
    expect(high.life).toBeLessThan(16)
  })
})

describe('stepEmber', () => {
  it('sobe e anda com o vento', () => {
    const e = ember({ drift: 10 })
    stepEmber(e, 0.02)
    expect(e.y).toBeCloseTo(500 - 40 * 0.02)
    expect(e.x).toBeCloseTo(100 + 10 * 0.02)
    expect(e.age).toBeCloseTo(0.02)
  })

  it('depois de uma pausa (aba escondida), não dá um salto', () => {
    const e = ember()
    stepEmber(e, 5)
    expect(e.age).toBeCloseTo(MAX_FRAME_SECONDS)
    expect(e.y).toBeCloseTo(500 - 40 * MAX_FRAME_SECONDS)
  })

  it('tempo negativo não volta a brasa', () => {
    const e = ember()
    stepEmber(e, -1)
    expect(e.y).toBe(500)
  })
})

describe('emberDrawX', () => {
  it('balança para os lados até a amplitude', () => {
    expect(emberDrawX(ember({ age: 0 }))).toBeCloseTo(100)
    expect(emberDrawX(ember({ age: 1 }))).toBeCloseTo(110) // um quarto de volta
    expect(emberDrawX(ember({ age: 3 }))).toBeCloseTo(90)
  })
})

describe('emberAlpha', () => {
  it('acende no começo e apaga no fim', () => {
    expect(emberAlpha(ember({ age: 0 }))).toBe(0)
    expect(emberAlpha(ember({ age: 10 }))).toBe(0)
    expect(emberAlpha(ember({ age: 0.5 }))).toBeLessThan(emberAlpha(ember({ age: 1.4 })))
    expect(emberAlpha(ember({ age: 9.5 }))).toBeLessThan(emberAlpha(ember({ age: 7 })))
  })

  it('fica entre 0 e 1 e tremula no meio', () => {
    for (let age = 0; age <= 10; age += 0.37) {
      const a = emberAlpha(ember({ age }))
      expect(a).toBeGreaterThanOrEqual(0)
      expect(a).toBeLessThanOrEqual(1)
    }
    expect(emberAlpha(ember({ age: 4 }))).toBeGreaterThanOrEqual(0.6)
  })

  it('sem vida, apagada', () => {
    expect(emberAlpha(ember({ life: 0 }))).toBe(0)
  })
})

describe('isEmberGone', () => {
  it('acaba ao apagar ou ao sair da área', () => {
    expect(isEmberGone(ember(), 800)).toBe(false)
    expect(isEmberGone(ember({ age: 10 }), 800)).toBe(true)
    expect(isEmberGone(ember({ y: -21 }), 800)).toBe(true)
    expect(isEmberGone(ember({ x: -61 }), 800)).toBe(true)
    expect(isEmberGone(ember({ x: 861 }), 800)).toBe(true)
  })
})

describe('parseRgbTriplet', () => {
  it('lê "r g b" (com ou sem vírgulas)', () => {
    expect(parseRgbTriplet(' 251 146 60 ')).toEqual([251, 146, 60])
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

describe('useEmbersStore', () => {
  beforeEach(() => setActivePinia(createPinia()))
  afterEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  it('começa ligado e guarda a escolha no aparelho', () => {
    reducedMotion(false)
    const store = useEmbersStore()
    expect(store.enabled).toBe(true)
    store.set(false)
    expect(store.enabled).toBe(false)
    expect(localStorage.getItem(EMBERS_STORAGE_KEY)).toBe('off')
  })

  it('com "reduzir movimento", começa desligado', () => {
    reducedMotion(true)
    expect(useEmbersStore().enabled).toBe(false)
  })

  it('a escolha salva vence o aparelho', () => {
    reducedMotion(true)
    localStorage.setItem(EMBERS_STORAGE_KEY, 'on')
    expect(useEmbersStore().enabled).toBe(true)
  })
})

describe('BaseSwitch', () => {
  it('mostra o nome e a explicação e avisa a troca', async () => {
    const wrapper = mount(BaseSwitch, { props: { modelValue: true, label: 'Fundo animado', hint: 'Brasas subindo.', testid: 'sw' } })
    const button = wrapper.get('[data-testid="sw"]')
    expect(button.attributes('role')).toBe('switch')
    expect(button.attributes('aria-checked')).toBe('true')
    expect(wrapper.text()).toContain('Fundo animado')
    expect(wrapper.text()).toContain('Brasas subindo.')
    await button.trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('sem explicação, sem aria-describedby', () => {
    const wrapper = mount(BaseSwitch, { props: { modelValue: false, label: 'X' } })
    expect(wrapper.get('[role="switch"]').attributes('aria-describedby')).toBeUndefined()
  })
})
