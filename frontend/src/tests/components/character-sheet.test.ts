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
          type: 'ATIVA_REACAO',
          name: 'Golpe',
          description: 'Dano',
          sparkCost: 2,
          emberCost: 1,
          upgradeDescription: '',
          resourceField: null,
          resourceCost: 0,
          targeting: null,
        },
      },
      global: { stubs },
    })

    expect(wrapper.text()).toContain('Editar habilidade')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')![0]![0]).toMatchObject({ id: 5, type: 'ATIVA_REACAO', name: 'Golpe', sparkCost: 2 })
  })

  test('alvos na mesa: dano nos alvos e um efeito que faz perder a vez', async () => {
    const wrapper = mount(SkillModal, { global: { stubs } })
    await wrapper.get('input').setValue('Onda de choque')
    await wrapper.get('textarea').setValue('Dano 1d6+1')
    expect(wrapper.find('[data-testid="skill-target-roll"]').exists()).toBe(false)
    await wrapper.get('[data-testid="skill-targeted"]').trigger('click')
    expect(wrapper.get('[data-testid="skill-target-dice"]').text()).toContain('1d6+1')
    await wrapper.get('[data-testid="skill-with-effect"]').trigger('click')
    await wrapper.get('[data-testid="effect-icon-stun"]').trigger('click')
    await wrapper.get('[data-testid="effect-skip-turn"]').trigger('click')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')![0]![0]).toMatchObject({
      name: 'Onda de choque',
      targeting: { roll: 'DANO', effect: { name: 'Atordoado', icon: 'stun', kind: 'DEBUFF', skipTurn: true } },
    })
  })

  test('alvos sem dano, sem cura e sem efeito: mostra o erro e não salva; a passiva não tem alvos', async () => {
    const wrapper = mount(SkillModal, { global: { stubs } })
    await wrapper.get('input').setValue('Grito')
    await wrapper.get('textarea').setValue('Assusta')
    await wrapper.get('[data-testid="skill-targeted"]').trigger('click')
    await wrapper.get('[data-testid="skill-target-roll"] select').setValue('NENHUM')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')).toBeUndefined()
    expect(wrapper.get('[data-testid="skill-targeting"] [role="alert"]').text()).toBe('Escolha o que acontece nos alvos: dano, cura ou um efeito')
    await wrapper.get('[data-testid="skill-type"] select').setValue('PASSIVA')
    expect(wrapper.find('[data-testid="skill-targeting"]').exists()).toBe(false)
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')![0]![0]).toMatchObject({ type: 'PASSIVA', targeting: null })
  })

  test('aprimorada: "Outro efeito ao aprimorar" começa da cópia do efeito e vai junto', async () => {
    const wrapper = mount(SkillModal, { global: { stubs } })
    await wrapper.get('input').setValue('Chama')
    await wrapper.findAll('textarea')[0]!.setValue('Dano 1d4')
    await wrapper.get('[data-testid="skill-targeted"]').trigger('click')
    await wrapper.get('[data-testid="skill-with-effect"]').trigger('click')
    await wrapper.get('[data-testid="effect-icon-burn"]').trigger('click')
    // Sem o texto do aprimoramento, não há o que aprimorar
    expect(wrapper.find('[data-testid="skill-upgrade-effect"]').exists()).toBe(false)
    await wrapper.findAll('textarea')[1]!.setValue('Passa a 2d4')
    expect(wrapper.get('[data-testid="skill-target-dice"]').text()).toContain('Aprimorada, rola 2d4')
    await wrapper.get('[data-testid="skill-upgrade-effect"]').trigger('click')
    const form = wrapper.get('[data-testid="skill-upgrade-effect-form"]')
    expect((form.get('input').element as HTMLInputElement).value).toBe('Queimando')
    await form.get('[data-testid="effect-skip-turn"]').trigger('click')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')![0]![0]).toMatchObject({
      targeting: { roll: 'DANO', effect: { name: 'Queimando', skipTurn: false }, upgradeEffect: { name: 'Queimando', skipTurn: true } },
    })
  })

  test('fora do RPG Maker (sem Brasa) não há efeito aprimorado', async () => {
    const wrapper = mount(SkillModal, { props: { showCosts: false }, global: { stubs } })
    await wrapper.get('[data-testid="skill-targeted"]').trigger('click')
    expect(wrapper.find('[data-testid="skill-upgrade-effect"]').exists()).toBe(false)
  })

  test('editar uma habilidade com alvos abre com eles; o cartão mostra o resumo', () => {
    const targeting = { roll: 'CURA' as const, effect: null, upgradeEffect: null, damageType: 'SOBRENATURAL' as const }
    const editingSkill = { tempId: 't', type: 'ATIVA_ACAO' as const, name: 'Bênção', description: 'Cura 1d4', sparkCost: 0, emberCost: 0, upgradeDescription: '', resourceField: null, resourceCost: 0, targeting }
    const wrapper = mount(SkillModal, { props: { editingSkill }, global: { stubs } })
    expect(wrapper.get('[data-testid="skill-targeted"]').attributes('aria-checked')).toBe('true')
    expect((wrapper.get('[data-testid="skill-target-roll"] select').element as HTMLSelectElement).value).toBe('CURA')
    const card = mount(SkillCard, { props: { skill: editingSkill } })
    expect(card.get('[data-testid="skill-targeting-summary"]').text()).toBe('Cura nos alvos')
  })

  test('oferece os 5 tipos e começa em Ativa (ação)', () => {
    const wrapper = mount(SkillModal, { global: { stubs } })
    const options = wrapper.findAll('[data-testid="skill-type"] option').map((o) => o.text())
    expect(options).toEqual(['Ativa (ação)', 'Ativa (movimento)', 'Ativa (reação)', 'Ativa (ação bônus)', 'Passiva'])
    expect((wrapper.get('[data-testid="skill-type"] select').element as HTMLSelectElement).value).toBe('ATIVA_ACAO')
  })

  test('passiva esconde os custos e salva sem Centelha, Brasa nem aprimoramento', async () => {
    const wrapper = mount(SkillModal, {
      props: { editingSkill: { tempId: 't', type: 'ATIVA_ACAO', name: 'Pele', description: 'Dura', sparkCost: 3, emberCost: 2, upgradeDescription: 'Mais', resourceField: null, resourceCost: 0, targeting: null } },
      global: { stubs },
    })
    await wrapper.get('[data-testid="skill-type"] select').setValue('PASSIVA')
    expect(wrapper.find('[data-testid="passive-hint"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Custo de Centelha')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')![0]![0]).toMatchObject({ type: 'PASSIVA', sparkCost: 0, emberCost: 0, upgradeDescription: '' })
  })

  test('fora do RPG Maker: escolhe o Recurso gasto e o custo (sem Centelha nem Brasa)', async () => {
    const wrapper = mount(SkillModal, {
      props: { showCosts: false, resources: [{ id: 'mana', label: 'Mana' }] },
      global: { stubs },
    })
    expect(wrapper.text()).not.toContain('Custo de Centelha')
    const options = wrapper.findAll('[data-testid="skill-resource"] option').map((o) => o.text())
    expect(options).toEqual(['Nenhum', 'Mana'])
    // O custo só aparece depois de escolher o Recurso
    expect(wrapper.find('[data-testid="skill-resource-cost"]').exists()).toBe(false)
    await wrapper.get('[data-testid="skill-resource"] select').setValue('mana')
    await wrapper.get('[data-testid="skill-resource-cost"] input').setValue('4')
    await wrapper.get('input').setValue('Raio')
    await wrapper.get('textarea').setValue('Dano 1d6')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')![0]![0]).toMatchObject({ name: 'Raio', sparkCost: 0, resourceField: 'mana', resourceCost: 4 })
  })

  test('sem Recursos no sistema, não oferece a escolha', () => {
    const wrapper = mount(SkillModal, { props: { showCosts: false }, global: { stubs } })
    expect(wrapper.find('[data-testid="skill-resource"]').exists()).toBe(false)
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

  test('fora do RPG Maker: mostra o Recurso que a habilidade gasta', () => {
    const wrapper = mount(SkillCard, {
      props: {
        skill: { name: 'Raio', description: 'Dano 1d6', sparkCost: 0, emberCost: 0, upgradeDescription: null, resourceField: 'mana', resourceCost: 4 },
        showCosts: false,
        resources: [{ id: 'mana', label: 'Mana' }],
      },
    })
    expect(wrapper.get('[data-testid="skill-resource-cost"]').text()).toBe('Gasta 4 Mana ao usar')
    expect(wrapper.text()).not.toContain('Centelha')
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
