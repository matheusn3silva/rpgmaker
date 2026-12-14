import { describe, expect, it } from 'vitest'
import {
  emphasis,
  findTopic,
  isTutorialTopic,
  topicForPanel,
  topicsOf,
  TUTORIAL_TOPIC_IDS,
  TUTORIAL_TOPICS,
} from '@/domain/tutorial'

describe('conteúdo do tutorial', () => {
  it('um tema para cada id, sem repetir, todos com passos', () => {
    expect(TUTORIAL_TOPICS.map((t) => t.id)).toEqual([...TUTORIAL_TOPIC_IDS])
    for (const topic of TUTORIAL_TOPICS) {
      expect(topic.title.length, topic.id).toBeGreaterThan(0)
      expect(topic.summary.length, topic.id).toBeGreaterThan(0)
      expect(topic.steps.length, topic.id).toBeGreaterThan(0)
    }
  })

  it('a ordem segue a lista lateral: primeiro o app, depois a mesa', () => {
    const groups = TUTORIAL_TOPICS.map((t) => t.group)
    expect(groups.lastIndexOf('app')).toBeLessThan(groups.indexOf('mesa'))
    expect(topicsOf('app').map((t) => t.id)).toEqual(['characters', 'tables', 'worlds', 'systems', 'classes', 'bestiary', 'npcs', 'account'])
  })

  it('negrito e código bem fechados em todos os textos', () => {
    const texts = TUTORIAL_TOPICS.flatMap((t) => [t.summary, ...t.steps, ...(t.tips ?? []), t.master ?? ''])
    for (const text of texts) {
      const leftover = emphasis(text).filter((p) => !p.strong && !p.code).map((p) => p.text).join('')
      expect(leftover, text).not.toMatch(/\*\*|`/)
    }
  })
})

describe('findTopic', () => {
  it('acha pelo id e cai no primeiro quando não conhece', () => {
    expect(findTopic('chat').id).toBe('chat')
    expect(findTopic('nada').id).toBe('characters')
    expect(findTopic(undefined).id).toBe('characters')
    expect(findTopic(['chat']).id).toBe('characters')
  })

  it('isTutorialTopic só aceita ids conhecidos', () => {
    expect(isTutorialTopic('drawing')).toBe(true)
    expect(isTutorialTopic('toString')).toBe(false)
  })
})

describe('topicForPanel', () => {
  it('cada painel da mesa abre o seu tema', () => {
    expect(topicForPanel('pieces')).toBe('pieces')
    expect(topicForPanel('chat')).toBe('chat')
    expect(topicForPanel('table')).toBe('table-settings')
    expect(topicForPanel('combat')).toBe('combat')
  })

  it('sem painel: o tema da ferramenta (desenho, mapa); senão, o tabuleiro', () => {
    expect(topicForPanel(null, 'map')).toBe('map')
    expect(topicForPanel(null, 'draw')).toBe('drawing')
    expect(topicForPanel(null, 'erase')).toBe('drawing')
    expect(topicForPanel(null, 'fog')).toBe('scenes')
    expect(topicForPanel(null, 'walls')).toBe('walls')
    expect(topicForPanel(null, 'move')).toBe('board')
    expect(topicForPanel('help')).toBe('board')
  })
})

describe('emphasis', () => {
  it('separa negrito e código do texto comum', () => {
    expect(emphasis('Toque em **Salvar** e role `1d20`.')).toEqual([
      { text: 'Toque em ' },
      { text: 'Salvar', strong: true },
      { text: ' e role ' },
      { text: '1d20', code: true },
      { text: '.' },
    ])
  })

  it('texto sem marcação fica inteiro; marcação aberta não vira negrito', () => {
    expect(emphasis('simples')).toEqual([{ text: 'simples' }])
    expect(emphasis('meio **aberto')).toEqual([{ text: 'meio **aberto' }])
  })
})
