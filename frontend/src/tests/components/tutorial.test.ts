// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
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
