// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import ChatPanel from '@/components/table/ChatPanel.vue'
import { MASTER_COLOR, PLAYER_COLORS } from '@/domain/chat-colors'
import type { ChatMessage } from '@/types/play.types'
import type { TableMember } from '@/types/table.types'

// O jsdom não rola elementos (o chat desce até a última mensagem)
Element.prototype.scrollTo = () => undefined

const members: TableMember[] = [
  { userId: 1, name: 'Ana', role: 'MESTRE', isMe: true },
  { userId: 2, name: 'Bruno', role: 'JOGADOR', isMe: false },
]
const message = (id: number, authorId: number, text: string): ChatMessage => ({
  id,
  text,
  roll: null,
  characterName: null,
  authorId,
  authorName: authorId === 1 ? 'Ana' : 'Bruno',
  createdAt: '2026-12-06T12:00:00Z',
})

const roll = (id: number, authorId: number, total: number): ChatMessage => ({
  ...message(id, authorId, '1d20'),
  roll: { formula: '1d20', total, terms: [{ kind: 'dice', sign: 1, count: 1, sides: 20, rolls: [total], kept: [true], subtotal: total }] },
})

function setup(messages: ChatMessage[] = [message(1, 1, 'Bem-vindos'), message(2, 2, 'Oi!')]) {
  return mount(ChatPanel, {
    props: {
      messages,
      myId: 1,
      rollers: [],
      hasOlder: false,
      loadingOlder: false,
      sending: false,
      quickRolls: [],
      members,
    },
  })
}

describe('ChatPanel', () => {
  afterEach(() => localStorage.clear())

  test('as dicas de rolagem ficam no (i) do canto: fechadas até tocar', async () => {
    const wrapper = setup()
    expect(wrapper.text()).not.toContain('Dica:')
    expect(wrapper.find('[data-testid="panel-tips"]').exists()).toBe(false)
    const toggle = wrapper.get('[data-testid="panel-tips-toggle"]')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('[data-testid="panel-tips"]').text()).toContain('2d20kh1')
  })

  test('cada pessoa tem a sua cor (avatar e nome); o Mestre em dourado, com a coroa', () => {
    const items = setup().findAll('[data-testid="chat-message"]')
    expect(items[0]!.attributes('style')).toContain(`--who: ${MASTER_COLOR}`)
    expect(items[0]!.get('[data-testid="chat-author"]').classes()).toContain('chat-name')
    // Mestre: coroa dourada no avatar; jogador: a inicial na cor dele
    const master = items[0]!.get('[data-testid="chat-avatar"]')
    expect(master.classes()).toContain('text-master')
    expect(master.find('svg').exists()).toBe(true)
    expect(items[1]!.attributes('style')).toContain(`--who: ${PLAYER_COLORS[0]}`)
    const player = items[1]!.get('[data-testid="chat-avatar"]')
    expect(player.classes()).toContain('chat-avatar')
    expect(player.text()).toBe('B')
    // O texto fica num balão
    expect(items[1]!.get('[data-testid="chat-bubble"]').text()).toBe('Oi!')
  })

  test('rolagem: cartão com o resultado em destaque', () => {
    const wrapper = setup([roll(1, 2, 17)])
    const card = wrapper.get('[data-testid="chat-list"] [data-testid="roll-card"]')
    expect(card.get('[data-testid="roll-total"]').text()).toContain('Resultado')
    expect(card.get('[data-testid="roll-total"]').text()).toContain('17')
  })

  test('os dados cabem numa linha só: do d4 ao d20', () => {
    const titles = setup()
      .findAll('[data-testid="dice-buttons"] [role="group"][aria-label="Dados"] button')
      .map((b) => b.attributes('aria-label'))
    expect(titles).toEqual(['Rolar 1d4', 'Rolar 1d6', 'Rolar 1d8', 'Rolar 1d10', 'Rolar 1d12', 'Rolar 1d20'])
  })

  test('"rolar como" fica embaixo, junto dos dados; no alto, só as abas', () => {
    const wrapper = setup()
    expect(wrapper.get('[data-testid="chat-footer"]').find('[data-testid="roll-as"]').exists()).toBe(true)
    expect(wrapper.get('header').find('[data-testid="roll-as"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('mensagens')
  })

  test('o campo diz "Mensagem…" e o botão de enviar só liga com texto', async () => {
    const wrapper = setup()
    const input = wrapper.get('[data-testid="chat-footer"] input')
    expect(input.attributes('placeholder')).toBe('Mensagem…')
    const send = wrapper.get('button[aria-label="Enviar"]')
    expect(send.attributes('disabled')).toBeDefined()
    await input.setValue('Olá')
    expect(send.attributes('disabled')).toBeUndefined()
    await wrapper.get('[data-testid="chat-footer"] form').trigger('submit')
    expect(wrapper.emitted('send')).toEqual([['Olá']])
  })

  test('os dados podem ser minimizados (e a escolha fica salva)', async () => {
    const wrapper = setup()
    const dice = () => wrapper.get('[data-testid="dice-buttons"]').element as HTMLElement
    expect(dice().style.display).toBe('')
    await wrapper.get('[data-testid="dice-toggle"]').trigger('click')
    expect(dice().style.display).toBe('none')
    expect(localStorage.getItem('rpgmaker.chat.dice')).toBe('closed')
    expect(setup().get('[data-testid="dice-toggle"]').attributes('aria-expanded')).toBe('false')
  })

  test('duas abas: Chat com tudo e Dados só com as rolagens; trocar não desmonta as listas', async () => {
    const wrapper = setup([message(1, 1, 'Bem-vindos'), roll(2, 2, 14), message(3, 2, 'Boa!')])
    const chat = () => wrapper.get('[data-testid="chat-list"]')
    const dice = () => wrapper.get('[data-testid="roll-list"]')
    expect(chat().findAll('[data-testid="chat-message"]')).toHaveLength(3)
    expect(dice().findAll('[data-testid="chat-message"]')).toHaveLength(1)
    expect(chat().classes()).not.toContain('invisible')
    expect(dice().classes()).toContain('invisible')

    await wrapper.get('[data-testid="chat-tab-dice"]').trigger('click')

    expect(wrapper.get('[data-testid="chat-tab-dice"]').attributes('aria-selected')).toBe('true')
    expect(dice().classes()).not.toContain('invisible')
    // A lista do chat continua lá (só fica invisível), com a rolagem dela
    expect(chat().classes()).toContain('invisible')
    expect(chat().findAll('[data-testid="chat-message"]')).toHaveLength(3)
  })

  test('aba Dados sem rolagens avisa', async () => {
    const wrapper = setup()
    expect(wrapper.get('[data-testid="roll-list"]').text()).toContain('Nenhuma rolagem ainda')
  })

  test('tocar num dado rola em nome de quem foi escolhido', async () => {
    const wrapper = setup()
    await wrapper.get('[data-testid="dice-buttons"] button[aria-label="Rolar 1d20"]').trigger('click')
    expect(wrapper.emitted('roll')).toEqual([[{ formula: '1d20' }]])
  })
})
