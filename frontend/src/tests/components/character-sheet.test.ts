// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { mount } from '@vue/test-utils'
import SkillModal from '@/components/character/SkillModal.vue'
import SkillCard from '@/components/character/SkillCard.vue'
import FormHistory from '@/components/character/form/FormHistory.vue'
import TabProficiencies from '@/components/character/tabs/TabProficiencies.vue'
import type { CharacterProficiency } from '@/types/character.types'

const stubs = { teleport: true }

describe('SkillModal', () => {
  test('não salva sem nome e descrição e mostra os erros', async () => {
    const wrapper = mount(SkillModal, { global: { stubs } })

    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('save')).toBeUndefined()
    expect(wrapper.text()).toContain('Informe o nome.')
    expect(wrapper.text()).toContain('Descreva o efeito.')
  })

  test('ao editar, começa preenchido e devolve o id da habilidade', async () => {
    const wrapper = mount(SkillModal, {
      props: {
        editingSkill: {
          tempId: 't',
          id: 5,
          name: 'Golpe',
          description: 'Dano',
          sparkCost: 2,
          emberCost: 1,
          upgradeDescription: '',
        },
      },
      global: { stubs },
    })

    expect(wrapper.text()).toContain('Editar habilidade')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')![0]![0]).toMatchObject({ id: 5, name: 'Golpe', sparkCost: 2 })
  })
})

describe('SkillCard', () => {
  test('mostra tipo, custo e aprimoramento', () => {
    const wrapper = mount(SkillCard, {
      props: {
        skill: { name: 'Expulsão', type: 'ATIVA_REACAO', description: 'Onda', sparkCost: 2, emberCost: 1, upgradeDescription: 'Escudo' },
      },
    })

    expect(wrapper.text()).toContain('Reação')
    expect(wrapper.text()).toContain('Centelha 2')
    expect(wrapper.text()).toContain('1 Brasa')
    expect(wrapper.text()).toContain('Escudo')
  })

  test('habilidade do jogador (sem tipo) aparece como Ação', () => {
    const wrapper = mount(SkillCard, {
      props: { skill: { name: 'X', description: 'Y', sparkCost: 0, emberCost: 0, upgradeDescription: null } },
    })
    expect(wrapper.text()).toContain('Ação')
    expect(wrapper.text()).toContain('Sem custo de Centelha')
  })
})

describe('FormHistory', () => {
  test('a pré-visualização renderiza o Markdown já sanitizado', async () => {
    const wrapper = mount(FormHistory, { props: { modelValue: '# Origem\n<img src=x onerror="alert(1)">' } })

    await wrapper.findAll('button').find((b) => b.text() === 'Pré-visualizar')!.trigger('click')

    const html = wrapper.get('.prose-rpg').html()
    expect(html).toContain('<h1')
    expect(html).not.toContain('onerror')
  })
})

describe('TabProficiencies', () => {
  const prof = (id: number, name: string, category: string, value: number) =>
    ({ id, proficiencyId: id, value, proficiency: { id, name, category } }) as CharacterProficiency

  test('mostra só perícias com pontos, agrupadas na ordem oficial', () => {
    const wrapper = mount(TabProficiencies, {
      props: {
        proficiencies: [
          prof(1, 'Medicina', 'PRATICA', 5),
          prof(2, 'Esquivar', 'COMBATE', 12),
          prof(3, 'Charme', 'SOCIAL', 0),
        ],
      },
    })

    const text = wrapper.text()
    expect(text).not.toContain('Charme')
    expect(text.indexOf('Combate')).toBeLessThan(text.indexOf('Prática'))
  })
})
