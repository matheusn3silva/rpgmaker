// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import FormAttributes from '@/components/character/form/FormAttributes.vue'
import SheetStatusEditor from '@/components/table/SheetStatusEditor.vue'
import { emptyForm, type CharacterForm } from '@/domain/character-form'

describe('Status no formulário da ficha', () => {
  test('ficha nova: mostra o cálculo, sem campos para editar', () => {
    const wrapper = mount(FormAttributes, { props: { form: emptyForm(), sparkAttribute: 'constitution', sparkPreview: 10 } })
    expect(wrapper.find('[data-testid="editable-status"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="embers-preview"]').text()).toContain('5')
    expect(wrapper.text()).toContain('Depois de salvar, você pode mudá-los à mão')
  })

  test('ficha criada: os status são campos; "Usar o cálculo" põe os valores dos atributos', async () => {
    const form: CharacterForm = { ...emptyForm(), constitution: 16, power: 12, status: { vitality: 40, spark: 30, embers: 9, soul: 500, movement: 10 } }
    const wrapper = mount(FormAttributes, { props: { form, sparkAttribute: 'constitution', sparkPreview: 14 } })
    const vitality = wrapper.get('[data-testid="status-vitality"] input').element as HTMLInputElement
    expect(vitality.value).toBe('40')
    expect(wrapper.get('[data-testid="status-spark"]').text()).toContain('Pelo cálculo: 14')

    await wrapper.get('[data-testid="use-calculation"]').trigger('click')
    expect(form.status).toEqual({ vitality: 13, spark: 14, embers: 6, soul: 144, movement: 8 })
  })

  test('sem classe, Centelha e Brasa não aparecem para editar', () => {
    const form = { ...emptyForm(), status: { vitality: 12, spark: 0, embers: 0, soul: 120, movement: 8 } }
    const wrapper = mount(FormAttributes, { props: { form, sparkAttribute: null, sparkPreview: null } })
    expect(wrapper.find('[data-testid="status-spark"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="status-vitality"]').exists()).toBe(true)
  })

  test('sistema sem Centelha (não é o RPG Maker): nem a prévia de Centelha e Brasa aparece', () => {
    const wrapper = mount(FormAttributes, { props: { form: emptyForm(), sparkAttribute: 'dexterity', sparkPreview: 10, usesSpark: false } })
    expect(wrapper.find('[data-testid="spark-preview"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="embers-preview"]').exists()).toBe(false)
  })
})

describe('Máximos da ficha na mesa', () => {
  test('edita só o que a ficha tem e envia só o que mudou', async () => {
    const wrapper = mount(SheetStatusEditor, { props: { status: { vitality: 12, spark: null, embers: null, soul: 120, movement: 8 } } })
    await wrapper.get('[data-testid="edit-maximums"]').trigger('click')
    expect(wrapper.find('[data-testid="max-spark"]').exists()).toBe(false)
    await wrapper.get('[data-testid="max-vitality"] input').setValue('15')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')).toEqual([[{ vitality: 15 }]])
    expect(wrapper.find('form').exists()).toBe(false)
  })

  test('sem mudança, não envia nada', async () => {
    const wrapper = mount(SheetStatusEditor, { props: { status: { vitality: 12, spark: 10, embers: 5, soul: 120, movement: 8 } } })
    await wrapper.get('[data-testid="edit-maximums"]').trigger('click')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')).toBeUndefined()
  })
})
