// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, ref } from 'vue'
import SheetFieldsEditor from '@/components/system/SheetFieldsEditor.vue'
import type { SheetField } from '@/types/system.types'

function mountEditor(fields: SheetField[], preview = true) {
  const model = ref<SheetField[]>(fields)
  const wrapper = mount(SheetFieldsEditor, {
    props: {
      modelValue: model.value,
      preview,
      'onUpdate:modelValue': (v: SheetField[]) => {
        model.value = v
        void wrapper.setProps({ modelValue: v })
      },
    },
  })
  return { wrapper, model }
}

afterEach(() => vi.restoreAllMocks())

describe('SheetFieldsEditor — seções e prévia', () => {
  test('"Adicionar seção" cria uma linha de seção, sem escolha de tipo', async () => {
    const { wrapper, model } = mountEditor([{ id: 'c1', label: 'Força', type: 'ATRIBUTO' }])
    await wrapper.get('[data-testid="sheet-field-add-section"]').trigger('click')
    expect(model.value.map((f) => f.type)).toEqual(['ATRIBUTO', 'SECAO'])
    const row = wrapper.get('[data-testid="sheet-field-1"]')
    expect(row.text()).toContain('Seção')
    expect(row.find('select').exists()).toBe(false)
    expect(row.get('input').attributes('placeholder')).toBe('Nome da seção (ex.: Combate)')
  })

  test('a prévia mostra a ficha com as seções, ao vivo', async () => {
    const { wrapper, model } = mountEditor([
      { id: 'c1', label: 'Combate', type: 'SECAO' },
      { id: 'c2', label: 'Força', type: 'ATRIBUTO' },
      { id: 'c3', label: '', type: 'TEXTO' },
    ])
    const preview = () => wrapper.get('[data-testid="sheet-field-preview"]')
    expect(preview().text()).toContain('Combate')
    expect(preview().text()).toContain('Força')
    expect(preview().text()).toContain('(sem nome)')

    model.value[0]!.label = 'Luta'
    await nextTick()
    expect(preview().text()).toContain('Luta')
  })

  test('no celular, as abas trocam entre os campos e a prévia', async () => {
    const { wrapper } = mountEditor([{ id: 'c1', label: 'Força', type: 'ATRIBUTO' }])
    const list = () => wrapper.get('[data-testid="sheet-field-0"]').element.closest('.space-y-3')!.className
    expect(wrapper.get('[data-testid="sheet-field-preview"]').classes()).toContain('hidden')
    await wrapper.get('[data-testid="sheet-field-tab-preview"]').trigger('click')
    expect(wrapper.get('[data-testid="sheet-field-tab-preview"]').attributes('aria-selected')).toBe('true')
    expect(wrapper.get('[data-testid="sheet-field-preview"]').classes()).not.toContain('hidden')
    expect(list()).toContain('hidden')
  })

  test('sem preview, nem abas nem prévia', () => {
    const { wrapper } = mountEditor([{ id: 'c1', label: 'Força', type: 'ATRIBUTO' }], false)
    expect(wrapper.find('[role="tablist"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="sheet-field-preview"]').exists()).toBe(false)
  })

  test('arrastar pela alça leva o campo para baixo de quem passou da metade', async () => {
    const { wrapper, model } = mountEditor([
      { id: 'a', label: 'A', type: 'ATRIBUTO' },
      { id: 'b', label: 'B', type: 'ATRIBUTO' },
      { id: 'c', label: 'C', type: 'ATRIBUTO' },
    ])
    const third = wrapper.get('[data-testid="sheet-field-2"]').element as HTMLElement
    vi.spyOn(third, 'getBoundingClientRect').mockReturnValue({ top: 100, height: 40, bottom: 140, left: 0, right: 0, width: 0, x: 0, y: 100 } as DOMRect)
    let point: Element = third
    document.elementFromPoint = vi.fn(() => point)

    const grip = wrapper.get('[data-testid="sheet-field-grip-0"]')
    await grip.trigger('pointerdown', { button: 0, pointerId: 1 })
    // Antes da metade de C: não troca
    grip.element.dispatchEvent(new MouseEvent('pointermove', { clientX: 5, clientY: 110 }))
    await nextTick()
    expect(model.value.map((f) => f.id)).toEqual(['a', 'b', 'c'])
    // Passou da metade: A vai para o fim
    grip.element.dispatchEvent(new MouseEvent('pointermove', { clientX: 5, clientY: 130 }))
    await nextTick()
    expect(model.value.map((f) => f.id)).toEqual(['b', 'c', 'a'])
    grip.element.dispatchEvent(new MouseEvent('pointerup'))
    // Depois de soltar, mover o ponteiro não muda nada
    point = wrapper.get('[data-testid="sheet-field-0"]').element
    grip.element.dispatchEvent(new MouseEvent('pointermove', { clientX: 5, clientY: 0 }))
    await nextTick()
    expect(model.value.map((f) => f.id)).toEqual(['b', 'c', 'a'])
  })
})
