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

describe('SheetFieldsEditor — fórmulas', () => {
  test('Calculado e Rolagem ganham o campo da fórmula, com a dica dos campos; a prévia faz a conta', async () => {
    const { wrapper, model } = mountEditor([
      { id: 'c1', label: 'Agilidade (AGI)', type: 'ATRIBUTO' },
      { id: 'c2', label: 'Defesa', type: 'CALCULADO', formula: '10 + {AGI}' },
      { id: 'c3', label: 'Nota', type: 'TEXTO' },
    ])
    expect(wrapper.find('[data-testid="sheet-field-formula-0"]').exists()).toBe(false)
    const formula = wrapper.get('[data-testid="sheet-field-formula-1"]')
    expect((formula.element as HTMLInputElement).value).toBe('10 + {AGI}')
    expect(wrapper.get('[data-testid="sheet-field-1"]').text()).toContain('Pode usar: {AGI}')
    const calc = () => wrapper.get('[data-testid="sheet-calc-c2"]').text()
    expect(calc()).toBe('Defesa10')

    // Preencher a prévia refaz a conta
    await wrapper.get('[data-testid="sheet-field-preview"] input[aria-label="Agilidade (AGI)"]').setValue('6')
    expect(calc()).toBe('Defesa16')
    await formula.setValue('5 + {AGI} * 2')
    expect(model.value[1]!.formula).toBe('5 + {AGI} * 2')
    expect(calc()).toBe('Defesa17')
  })
})

describe('SheetFieldsEditor — Listas', () => {
  test('a Lista ganha as colunas; a prévia deixa adicionar e preencher linhas', async () => {
    const { wrapper, model } = mountEditor([{ id: 'c1', label: 'Armas', type: 'LISTA', columns: [{ id: 'k1', label: 'Nome', type: 'TEXTO' }] }])
    await wrapper.get('[data-testid="sheet-field-add-column-0"]').trigger('click')
    expect(model.value[0]!.columns).toEqual([
      { id: 'k1', label: 'Nome', type: 'TEXTO' },
      { id: 'k2', label: '', type: 'TEXTO' },
    ])
    const columns = wrapper.get('[data-testid="sheet-field-columns-0"]')
    await columns.findAll('input')[1]!.setValue('Dano')
    await columns.findAll('select')[1]!.setValue('ROLAGEM')
    expect(model.value[0]!.columns![1]).toEqual({ id: 'k2', label: 'Dano', type: 'ROLAGEM' })

    const preview = () => wrapper.get('[data-testid="sheet-field-preview"]')
    await preview().get('[data-testid="sheet-list-add-c1"]').trigger('click')
    const row = preview().get('[data-testid="sheet-list-c1-0"]')
    expect(row.findAll('input')).toHaveLength(2)
    await row.get('input[aria-label="Dano da linha 1 de Armas"]').setValue('1d8')
    expect((row.get('input[aria-label="Dano da linha 1 de Armas"]').element as HTMLInputElement).value).toBe('1d8')
    await preview().get('[aria-label="Remover a linha 1 de Armas"]').trigger('click')
    expect(preview().find('[data-testid="sheet-list-c1-0"]').exists()).toBe(false)
  })
})
