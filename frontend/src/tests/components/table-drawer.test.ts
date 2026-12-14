// @vitest-environment jsdom
import { afterEach, describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import TableDrawer from '@/components/table/TableDrawer.vue'
import { dockWidthKey } from '@/domain/panel-layout'

// O jsdom tem 1024 px de largura e não tem matchMedia: o painel trata como computador
const widthOf = (wrapper: ReturnType<typeof mount>) => wrapper.get('section').attributes('style')

describe('TableDrawer — painéis encaixados da Mesa', () => {
  afterEach(() => localStorage.clear())

  test('computador: encaixa à esquerda com a largura inicial da tela, sem cobrir o mapa', () => {
    const wrapper = mount(TableDrawer, { props: { title: 'Habilidades' } })
    const section = wrapper.get('section')
    expect(section.attributes('data-side')).toBe('left')
    expect(widthOf(wrapper)).toContain('width: 320px')
    // No computador fica no fluxo da página (o mapa ocupa o resto); no celular, gaveta de baixo
    expect(section.classes()).toEqual(expect.arrayContaining(['sm:relative', 'fixed', 'bottom-0']))
    expect(section.classes()).toContain('vtt-panel')
    expect(wrapper.find('[data-testid="panel-reset"]').exists()).toBe(false)
  })

  test('cada lado guarda a sua largura: a gaveta e o chat são independentes', () => {
    localStorage.setItem(dockWidthKey('left'), '420')
    expect(widthOf(mount(TableDrawer, { props: { title: 'Ficha' } }))).toContain('width: 420px')
    expect(widthOf(mount(TableDrawer, { props: { title: 'Chat', side: 'right' } }))).toContain('width: 300px')
  })

  test('setas na borda mudam a largura, salvam e "voltar" desfaz', async () => {
    const wrapper = mount(TableDrawer, { props: { title: 'Habilidades' } })
    await wrapper.get('[data-testid="panel-resize-side"]').trigger('keydown', { key: 'ArrowRight' })
    expect(widthOf(wrapper)).toContain('width: 344px')
    expect(localStorage.getItem(dockWidthKey('left'))).toBe('344')

    await wrapper.get('[data-testid="panel-reset"]').trigger('click')
    expect(widthOf(wrapper)).toContain('width: 320px')
    expect(localStorage.getItem(dockWidthKey('left'))).toBeNull()
  })

  test('no chat (direita), a alça fica do lado de dentro: a seta para a esquerda alarga', async () => {
    const wrapper = mount(TableDrawer, { props: { title: 'Chat', side: 'right' } })
    const handle = wrapper.get('[data-testid="panel-resize-side"]')
    expect(handle.classes()).toContain('-left-1.5')
    await handle.trigger('keydown', { key: 'ArrowLeft' })
    expect(widthOf(wrapper)).toContain('width: 324px')
  })

  test('não passa do máximo de cada lado', async () => {
    localStorage.setItem(dockWidthKey('left'), '9999')
    const wrapper = mount(TableDrawer, { props: { title: 'Ficha' } })
    // 1024 de tela − 320 do mapa = 704; o máximo da gaveta (560) vem antes
    expect(widthOf(wrapper)).toContain('width: 560px')
  })

  test('fecha pelo X e pelo Esc', async () => {
    const wrapper = mount(TableDrawer, { props: { title: 'Ficha' } })
    await wrapper.get('button[aria-label="Fechar Ficha"]').trigger('click')
    await wrapper.get('section').trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('close')).toHaveLength(2)
  })

  test('hideTitle: o título fica só para o leitor de tela', () => {
    const wrapper = mount(TableDrawer, { props: { title: 'Chat e dados', hideTitle: true } })
    expect(wrapper.get('h2').classes()).toContain('sr-only')
    expect(wrapper.get('section').attributes('aria-labelledby')).toBe(wrapper.get('h2').attributes('id'))
  })

  test('dicas: o (i) do cabeçalho mostra e esconde as explicações (fechadas ao abrir)', async () => {
    const wrapper = mount(TableDrawer, { props: { title: 'Batalha', tipsTitle: 'Como funciona' }, slots: { tips: '<p>A ordem sai sozinha.</p>' } })
    const toggle = wrapper.get('[data-testid="panel-tips-toggle"]')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[data-testid="panel-tips"]').exists()).toBe(false)
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('[data-testid="panel-tips"]').text()).toBe('Como funcionaA ordem sai sozinha.')
    await toggle.trigger('click')
    expect(wrapper.find('[data-testid="panel-tips"]').exists()).toBe(false)
  })

  test('sem dicas, sem o (i)', () => {
    expect(mount(TableDrawer, { props: { title: 'Peças' } }).find('[data-testid="panel-tips-toggle"]').exists()).toBe(false)
  })
})
