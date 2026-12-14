// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { setMotionAllowed } from '@/composables/useReducedMotion'
import TutorialAnimation from '@/components/tutorial/TutorialAnimation.vue'
import TutorialTopicView from '@/components/tutorial/TutorialTopicView.vue'
import { findTopic, TUTORIAL_TOPIC_IDS } from '@/domain/tutorial'

describe('TutorialAnimation', () => {
  test.each(TUTORIAL_TOPIC_IDS)('tem uma cena para "%s"', (topic) => {
    const wrapper = mount(TutorialAnimation, { props: { topic, label: 'Exemplo' } })
    expect(wrapper.find('g.scene').exists()).toBe(true)
    expect(wrapper.get('svg').attributes('aria-label')).toBe('Exemplo')
  })
})

describe('TutorialTopicView', () => {
  test('mostra os passos numerados, o negrito e o aviso do Mestre', () => {
    const topic = findTopic('pieces')
    const wrapper = mount(TutorialTopicView, { props: { topic } })

    expect(wrapper.findAll('ol > li')).toHaveLength(topic.steps.length)
    expect(wrapper.find('strong').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('**')
    expect(wrapper.text()).toContain('Só o Mestre:')
  })

  test('pausa e continua a animação', async () => {
    const wrapper = mount(TutorialTopicView, { props: { topic: findTopic('chat') } })
    const button = wrapper.get('button[aria-label="Pausar animação"]')

    await button.trigger('click')

    expect(wrapper.get('svg').classes()).toContain('paused')
    expect(wrapper.find('button[aria-label="Continuar animação"]').exists()).toBe(true)
  })
})

/** Aparelho com "reduzir movimento" ligado (ou não); `change` simula a troca na configuração. */
function mockReducedMotion(matches: boolean) {
  const listeners = new Set<(e: MediaQueryListEvent) => void>()
  const media = {
    matches,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => listeners.delete(fn),
  }
  vi.stubGlobal('matchMedia', vi.fn(() => media))
  return {
    listeners,
    change(value: boolean) {
      listeners.forEach((fn) => fn({ matches: value } as MediaQueryListEvent))
    },
  }
}

describe('TutorialTopicView com "reduzir movimento"', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    setMotionAllowed(false)
  })

  test('mostra a cena parada com o aviso e o botão Ver animação, sem o Pausar', () => {
    mockReducedMotion(true)
    const wrapper = mount(TutorialTopicView, { props: { topic: findTopic('chat') } })

    expect(wrapper.get('[data-testid="tutorial-still"]').text()).toContain('Animação reduzida pelo seu aparelho')
    expect(wrapper.find('button[aria-label="Pausar animação"]').exists()).toBe(false)
    expect(wrapper.get('svg').classes()).not.toContain('motion')
  })

  test('Ver animação anima a cena e devolve o botão de pausar', async () => {
    mockReducedMotion(true)
    const wrapper = mount(TutorialTopicView, { props: { topic: findTopic('chat') } })

    await wrapper.get('[data-testid="tutorial-still"] button').trigger('click')

    expect(wrapper.get('svg').classes()).toContain('motion')
    expect(wrapper.find('[data-testid="tutorial-still"]').exists()).toBe(false)
    expect(wrapper.find('button[aria-label="Pausar animação"]').exists()).toBe(true)
  })

  test('a escolha vale para os outros temas do tutorial', async () => {
    mockReducedMotion(true)
    const first = mount(TutorialTopicView, { props: { topic: findTopic('chat') } })
    await first.get('[data-testid="tutorial-still"] button').trigger('click')
    first.unmount()

    const next = mount(TutorialTopicView, { props: { topic: findTopic('pieces') } })

    expect(next.find('[data-testid="tutorial-still"]').exists()).toBe(false)
    expect(next.get('svg').classes()).toContain('motion')
  })

  test('sem o pedido do aparelho, não mostra o aviso', () => {
    mockReducedMotion(false)
    const wrapper = mount(TutorialTopicView, { props: { topic: findTopic('chat') } })

    expect(wrapper.find('[data-testid="tutorial-still"]').exists()).toBe(false)
    expect(wrapper.find('button[aria-label="Pausar animação"]').exists()).toBe(true)
  })

  test('acompanha a troca na configuração do aparelho e para de ouvir ao sair', async () => {
    const media = mockReducedMotion(false)
    const wrapper = mount(TutorialTopicView, { props: { topic: findTopic('chat') } })

    media.change(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-testid="tutorial-still"]').exists()).toBe(true)

    wrapper.unmount()
    expect(media.listeners.size).toBe(0)
  })
})
