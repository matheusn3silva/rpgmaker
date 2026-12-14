import { describe, test, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import CharacterCard from '@/components/character/CharacterCard.vue'
import type { CharacterSummary } from '@/types/character.types'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div/>' } }]
})

const mockCharacter: CharacterSummary = {
  id: 1,
  name: 'Gandalf',
  race: 'Elfo',
  level: 10,
  classId: 1,
  class_name: 'Lumen',
  archetype: 'LUMEN',
  createdAt: '2024-01-01',
  history: null,
}

const mountCard = (over: Partial<CharacterSummary> = {}) =>
  mount(CharacterCard, { props: { character: { ...mockCharacter, ...over } }, global: { plugins: [router] } })

describe('CharacterCard', () => {
    test('Deve exibir o nome do personagem', () => {
        expect(mountCard().text()).toContain('Gandalf')
    })

    test('Deve exibir raça e classe', () => {
        const text = mountCard().text()
        expect(text).toContain('Elfo')
        expect(text).toContain('Lumen')
    })

    test('Deve exibir o Grau num selo sobre o retrato', () => {
        expect(mountCard().get('[data-testid="character-badge"]').text()).toBe('Grau 10')
    })

    test('Deve emitir evento delete ao clicar em Excluir', async () => {
        const wrapper = mountCard()
        await wrapper.get('[data-testid="character-delete"]').trigger('click')
        expect(wrapper.emitted('delete')).toEqual([[1]])
    })

    test('o cartão abre a ficha; Editar leva ao formulário', () => {
        const links = mountCard().findAll('a').map((a) => a.attributes('href'))
        expect(links).toContain('/characters/1')
        expect(links).toContain('/characters/1/edit')
    })
})

describe('CharacterCard — estilo galeria (retrato grande)', () => {
    test('com foto: o retrato grande em cima', () => {
        const img = mountCard({ photoUrl: '/uploads/g.png' }).get('[data-testid="character-portrait"] img')
        expect(img.attributes('src')).toBe('/uploads/g.png')
    })

    test('sem foto: a inicial grande no lugar do retrato', () => {
        const portrait = mountCard().get('[data-testid="character-portrait"]')
        expect(portrait.find('img').exists()).toBe(false)
        expect(portrait.text()).toContain('G')
    })

    test('uma linha da história (ou o aviso de que não tem)', () => {
        expect(mountCard().get('[data-testid="character-excerpt"]').text()).toBe('Sem história escrita ainda.')
        expect(mountCard({ history: 'Um **mago** cinzento.' }).get('[data-testid="character-excerpt"]').text()).toBe('Um mago cinzento.')
    })

    test('no pé, os recursos do sistema da ficha', () => {
        const text = mountCard({ status: { vitality: 12, spark: 7, embers: 3, soul: 120, movement: 8 } }).text()
        expect(text).toContain('12 de Vida')
        expect(text).toContain('7 de Centelha')
        expect(text).toContain('3 de Brasa')
        expect(text).toContain('8 de Movimento')
    })

    test('sistema fora do oficial e mundo aparecem como ícones (com o nome para leitores de tela)', () => {
        const wrapper = mountCard({
            system: { id: 4, name: 'Horror', key: null, baseParts: ['ATRIBUTOS'] },
            world: { id: 2, name: 'Terra em Queda' },
        })
        expect(wrapper.get('[data-testid="character-system"]').text()).toBe('Sistema: Horror')
        expect(wrapper.get('[data-testid="character-world"]').text()).toBe('Mundo: Terra em Queda')
        expect(mountCard().find('[data-testid="character-system"]').exists()).toBe(false)
    })
})
