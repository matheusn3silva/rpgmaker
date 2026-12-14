import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PageTitle from '@/components/ui/PageTitle.vue'
import { NAV_SECTIONS, SECTION_KEYS, SECTIONS, sectionForPath } from '@/domain/sections'

/** Os menus com cor própria (Tutorial e Configurações ficam neutros). */
const COLORED = SECTION_KEYS.filter((key) => SECTIONS[key].color !== 'neutra')

describe('sectionForPath', () => {
  it('acha o menu pelo começo do caminho', () => {
    expect(sectionForPath('/characters')).toBe('characters')
    expect(sectionForPath('/characters/12/edit')).toBe('characters')
    expect(sectionForPath('/tables/3')).toBe('tables')
    expect(sectionForPath('/npcs/new')).toBe('npcs')
    expect(sectionForPath('/bestiary/7')).toBe('bestiary')
    expect(sectionForPath('/settings')).toBe('settings')
  })

  it('só aceita o caminho inteiro do menu', () => {
    expect(sectionForPath('/tablesx')).toBeNull()
    expect(sectionForPath('/npcsomething')).toBeNull()
  })

  it('fora dos menus não tem seção', () => {
    expect(sectionForPath('/')).toBeNull()
    expect(sectionForPath('/login')).toBeNull()
    expect(sectionForPath('/join/ABCD2345')).toBeNull()
  })
})

describe('SECTIONS', () => {
  it('o menu lateral tem os 9 itens na ordem de sempre', () => {
    expect(NAV_SECTIONS.map((key) => SECTIONS[key].label)).toEqual([
      'Personagens',
      'Mesas',
      'Mundos',
      'Sistemas',
      'Classes',
      'NPCs',
      'Bestiário',
      'Tutorial',
      'Configurações',
    ])
  })

  it('cada menu tem um ícone, um caminho e uma cor só dele', () => {
    const icons = SECTION_KEYS.map((key) => SECTIONS[key].icon)
    const paths = SECTION_KEYS.map((key) => SECTIONS[key].path)
    const colors = COLORED.map((key) => SECTIONS[key].color)
    expect(new Set(icons).size).toBe(icons.length)
    expect(new Set(paths).size).toBe(paths.length)
    expect(new Set(colors).size).toBe(colors.length)
  })

  it('as cores escolhidas pelo autor', () => {
    expect(SECTIONS.characters.color).toBe('azul')
    expect(SECTIONS.tables.color).toBe('verde')
    expect(SECTIONS.worlds.color).toBe('turquesa')
    expect(SECTIONS.systems.color).toBe('roxo')
    expect(SECTIONS.classes.color).toBe('dourado')
    expect(SECTIONS.npcs.color).toBe('laranja')
    expect(SECTIONS.bestiary.color).toBe('vermelho')
  })
})

describe('PageTitle', () => {
  it('mostra o título, o subtítulo e o ícone do menu', () => {
    const wrapper = mount(PageTitle, { props: { section: 'npcs', title: 'NPCs', subtitle: 'Só você vê.' } })
    expect(wrapper.find('h1').text()).toBe('NPCs')
    expect(wrapper.text()).toContain('Só você vê.')
    expect(wrapper.get('[data-testid="page-title"]').attributes('data-section')).toBe('npcs')
    expect(wrapper.get('[data-testid="page-title-icon"]').classes()).toContain('text-section')
    expect(wrapper.find('[data-testid="page-title-icon"] svg').exists()).toBe(true)
  })

  it('sem subtítulo, só o título', () => {
    const wrapper = mount(PageTitle, { props: { section: 'settings', title: 'Configurações' } })
    expect(wrapper.findAll('p')).toHaveLength(0)
  })
})
