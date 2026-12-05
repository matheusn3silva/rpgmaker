// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import CampaignPanel from '@/components/table/CampaignPanel.vue'
import type { JournalEntry, TableContent } from '@/types/campaign.types'
import type { TableMember } from '@/types/table.types'

const members: TableMember[] = [
  { userId: 1, name: 'Mestre', role: 'MESTRE', isMe: true },
  { userId: 2, name: 'Ana', role: 'JOGADOR', isMe: false },
  { userId: 3, name: 'Beto', role: 'JOGADOR', isMe: false },
]

const content = (over: Partial<TableContent> = {}): TableContent => ({
  id: 7,
  title: 'Carta do Duque',
  body: 'O selo está **quebrado**.',
  imageUrl: null,
  visibility: 'ESCONDIDO',
  sharedWith: [],
  revealedAt: null,
  updatedAt: '2026-12-05T10:00:00.000Z',
  ...over,
})

function mountPanel(props: { isMaster: boolean; contents?: TableContent[]; journal?: JournalEntry[]; myId?: number; tab?: 'contents' | 'journal' }) {
  return mount(CampaignPanel, {
    props: { members, loading: false, busy: false, contents: [], journal: [], journalLoading: false, journalHasOlder: false, myId: 1, ...props },
  })
}

const entry = (id: number, authorId: number | null): JournalEntry => ({
  id,
  title: `Sessão ${id}`,
  body: 'Descemos à cripta.',
  authorId,
  authorName: authorId === 2 ? 'Ana' : 'Beto',
  createdAt: '2026-12-05T10:00:00.000Z',
  updatedAt: '2026-12-05T10:00:00.000Z',
})

const button = (wrapper: ReturnType<typeof mountPanel>, label: string) => {
  const found = wrapper.findAll('button').find((b) => b.text().includes(label))
  if (!found) throw new Error(`botão "${label}" não encontrado`)
  return found
}

describe('CampaignPanel', () => {
  test('o Mestre vê para quem está mostrando e revela a todos', async () => {
    const wrapper = mountPanel({ isMaster: true, contents: [content()] })
    expect(wrapper.text()).toContain('Escondido')
    expect(wrapper.html()).toContain('<strong>quebrado</strong>')

    await button(wrapper, 'Revelar a todos').trigger('click')
    expect(wrapper.emitted('update')).toEqual([[7, { visibility: 'TODOS' }]])
  })

  test('o Mestre escolhe jogadores e revela só para eles', async () => {
    const wrapper = mountPanel({ isMaster: true, contents: [content()] })
    await button(wrapper, 'Escolher jogadores').trigger('click')

    const boxes = wrapper.findAll('input[type="checkbox"]')
    expect(boxes).toHaveLength(2) // só jogadores, sem o Mestre
    await boxes[1]!.trigger('change')
    await button(wrapper, 'Revelar para 1').trigger('click')
    expect(wrapper.emitted('update')).toEqual([[7, { visibility: 'ESCOLHIDOS', sharedWith: [3] }]])
  })

  test('mostra os nomes de quem recebeu', () => {
    const wrapper = mountPanel({ isMaster: true, contents: [content({ visibility: 'ESCOLHIDOS', sharedWith: [2, 3] })] })
    expect(wrapper.text()).toContain('Ana, Beto')
  })

  test('criar: o conteúdo nasce escondido', async () => {
    const wrapper = mountPanel({ isMaster: true, contents: [] })
    await button(wrapper, 'Novo conteúdo').trigger('click')
    await wrapper.find('input').setValue('  Mapa da cripta ')
    await wrapper.find('form').trigger('submit')
    expect(wrapper.emitted('create')).toEqual([[{ title: 'Mapa da cripta', body: '' }]])
  })

  test('o jogador só lê: sem controles de revelar, editar ou apagar', () => {
    const wrapper = mountPanel({
      isMaster: false,
      contents: [content({ visibility: null, revealedAt: '2026-12-01T10:00:00.000Z' })],
    })
    expect(wrapper.text()).toContain('Carta do Duque')
    expect(wrapper.text()).toContain('Revelado em')
    expect(wrapper.text()).not.toContain('Revelar a todos')
    expect(wrapper.text()).not.toContain('Novo conteúdo')
    expect(wrapper.find('[aria-label^="Apagar"]').exists()).toBe(false)
  })

  test('jogador sem nada revelado vê a mensagem de vazio', () => {
    expect(mountPanel({ isMaster: false, contents: [] }).text()).toContain('Nada revelado ainda.')
  })

  describe('aba Registro', () => {
    test('o jogador escreve e só edita/apaga as próprias entradas', async () => {
      const wrapper = mountPanel({ isMaster: false, myId: 2, tab: 'journal', journal: [entry(2, 3), entry(1, 2)] })
      expect(wrapper.find('[data-testid="journal-1"] [aria-label="Apagar Sessão 1"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="journal-2"] [aria-label="Apagar Sessão 2"]').exists()).toBe(false)
      expect(wrapper.text()).toContain('por Beto')

      await button(wrapper, 'Escrever no registro').trigger('click')
      await wrapper.find('input').setValue('Sessão 3')
      await wrapper.find('textarea').setValue('  A cripta caiu.  ')
      await wrapper.find('form').trigger('submit')
      expect(wrapper.emitted('journal-create')).toEqual([[{ title: 'Sessão 3', body: 'A cripta caiu.' }]])
    })

    test('o Mestre apaga qualquer entrada (com confirmação)', async () => {
      const wrapper = mountPanel({ isMaster: true, tab: 'journal', journal: [entry(1, 2)] })
      await wrapper.find('[aria-label="Apagar Sessão 1"]').trigger('click')
      await button(wrapper, 'Apagar').trigger('click')
      expect(wrapper.emitted('journal-remove')).toEqual([[1]])
    })

    test('trocar de aba avisa o pai (v-model:tab)', async () => {
      const wrapper = mountPanel({ isMaster: false, tab: 'contents' })
      await wrapper.findAll('[role="tab"]')[1]!.trigger('click')
      expect(wrapper.emitted('update:tab')).toEqual([['journal']])
    })
  })
})
