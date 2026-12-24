import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'

/** Último valor emitido em update:modelValue. */
const lastEmit = (wrapper: { emitted: (e: string) => unknown[][] | undefined }) => {
  const calls = wrapper.emitted('update:modelValue')!
  return calls[calls.length - 1]
}

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div/>' } }],
})

describe('BaseButton', () => {
  test('é um <button type="button"> por padrão e emite click', async () => {
    const wrapper = mount(BaseButton, { slots: { default: 'Salvar' } })
    const button = wrapper.get('button')

    expect(button.attributes('type')).toBe('button')
    await button.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  test('vira link do router quando recebe "to"', () => {
    const wrapper = mount(BaseButton, { props: { to: '/characters' }, global: { plugins: [router] } })
    expect(wrapper.get('a').attributes('href')).toBe('/characters')
  })

  test('fica desabilitado enquanto carrega', () => {
    const wrapper = mount(BaseButton, { props: { loading: true } })
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
    expect(wrapper.get('button').attributes('aria-busy')).toBe('true')
  })
})

describe('BaseInput', () => {
  test('liga o label ao campo e mostra o erro', () => {
    const wrapper = mount(BaseInput, { props: { label: 'Nome', error: 'Obrigatório' } })
    const input = wrapper.get('input')

    expect(wrapper.get('label').attributes('for')).toBe(input.attributes('id'))
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(wrapper.text()).toContain('Obrigatório')
  })

  test('campo de texto emite a string digitada', async () => {
    const wrapper = mount(BaseInput, { props: { modelValue: '' } })
    await wrapper.get('input').setValue('Ômega')
    expect(lastEmit(wrapper)).toEqual(['Ômega'])
  })

  test('campo numérico emite número', async () => {
    const wrapper = mount(BaseInput, { props: { type: 'number', modelValue: 0 } })
    await wrapper.get('input').setValue('1.75')
    expect(lastEmit(wrapper)).toEqual([1.75])
  })

  test('campo numérico vazio não zera durante a digitação, só ao sair do campo', async () => {
    const wrapper = mount(BaseInput, { props: { type: 'number', modelValue: 5 } })
    const input = wrapper.get('input')

    ;(input.element as HTMLInputElement).value = ''
    await input.trigger('input')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await input.trigger('change')
    expect(lastEmit(wrapper)).toEqual([0])
  })

  test('número opcional (nullable) deixado vazio devolve vazio, não 0', async () => {
    const wrapper = mount(BaseInput, { props: { type: 'number', modelValue: 5, nullable: true } })
    const input = wrapper.get('input')
    ;(input.element as HTMLInputElement).value = ''
    await input.trigger('change')
    expect(lastEmit(wrapper)).toEqual([''])
  })
})

describe('BaseTabs', () => {
  const tabs = [
    { id: 'a', label: 'Aba A' },
    { id: 'b', label: 'Aba B' },
    { id: 'c', label: 'Aba C' },
  ]

  test('marca a aba ativa e emite ao clicar', async () => {
    const wrapper = mount(BaseTabs, { props: { tabs, modelValue: 'a' } })
    const buttons = wrapper.findAll('[role=tab]')

    expect(buttons[0]!.attributes('aria-selected')).toBe('true')
    await buttons[1]!.trigger('click')
    expect(lastEmit(wrapper)).toEqual(['b'])
  })

  test('setas do teclado navegam entre as abas, dando a volta no fim', async () => {
    const wrapper = mount(BaseTabs, { props: { tabs, modelValue: 'c' } })
    await wrapper.get('[role=tablist]').trigger('keydown', { key: 'ArrowRight' })
    expect(lastEmit(wrapper)).toEqual(['a'])
  })
})

describe('BaseModal', () => {
  const mountModal = () =>
    mount(BaseModal, {
      props: { title: 'Excluir personagem' },
      slots: { default: 'Corpo' },
      global: { stubs: { teleport: true } },
    })

  test('é um diálogo acessível com título', () => {
    const wrapper = mountModal()
    const dialog = wrapper.get('[role=dialog]')

    expect(dialog.attributes('aria-modal')).toBe('true')
    expect(wrapper.get(`#${dialog.attributes('aria-labelledby')}`).text()).toBe('Excluir personagem')
  })

  test('fecha com Esc, no X e clicando fora', async () => {
    const wrapper = mountModal()

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.get('[aria-label=Fechar]').trigger('click')
    await wrapper.get('.fixed').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(3)
    wrapper.unmount()
  })
})
