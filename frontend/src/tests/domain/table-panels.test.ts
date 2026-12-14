import { describe, expect, it } from 'vitest'
import { DEFAULT_PINNED, panelTip, readPinned, splitPanels, togglePinned, TOPBAR_ASIDE, TOPBAR_CORNER } from '@/domain/table-panels'

describe('menus de cima da mesa', () => {
  it('padrão: o jogador não tem Peças, Jogadores nem Mesa na barra; o Mestre não tem Mesa', () => {
    expect(readPinned(null, 'player')).not.toContain('pieces')
    expect(readPinned(null, 'player')).not.toContain('players')
    expect(readPinned(null, 'player')).not.toContain('table')
    expect(readPinned(null, 'master')).toContain('pieces')
    expect(readPinned(null, 'master')).not.toContain('table')
    expect(readPinned(null, 'master')).not.toContain('help')
  })

  it('lê o que foi salvo, na ordem da barra e sem repetir', () => {
    expect(readPinned('["chat","pieces","chat"]', 'player')).toEqual(['pieces', 'chat'])
  })

  it('ignora menus desconhecidos e volta ao padrão quando o texto está estragado', () => {
    expect(readPinned('["chat","dragao"]', 'player')).toEqual(['chat'])
    expect(readPinned('{oops', 'master')).toEqual([...DEFAULT_PINNED.master])
    expect(readPinned('"chat"', 'player')).toEqual([...DEFAULT_PINNED.player])
  })

  it('aceita a barra vazia (tudo em "Mais")', () => {
    expect(readPinned('[]', 'master')).toEqual([])
  })

  it('fixar e tirar mantém a ordem da barra', () => {
    expect(togglePinned(['chat'], 'pieces')).toEqual(['pieces', 'chat'])
    expect(togglePinned(['pieces', 'chat'], 'pieces')).toEqual(['chat'])
  })

  it('separa os menus em barra e "Mais"', () => {
    const available = [{ value: 'pieces' }, { value: 'chat' }, { value: 'help' }]
    expect(splitPanels(available, ['chat'])).toEqual({ bar: [{ value: 'chat' }], more: [{ value: 'pieces' }, { value: 'help' }] })
  })
})

describe('barra de cima', () => {
  it('a dica mostra o atalho quando há um', () => {
    expect(panelTip('Ficha', 'F')).toBe('Ficha (atalho: F)')
    expect(panelTip('Ficha', null)).toBe('Ficha')
    expect(panelTip('Ficha', undefined)).toBe('Ficha')
  })

  it('chat, jogadores e mesa ficam no canto direito (no computador)', () => {
    expect(TOPBAR_ASIDE).toEqual(['chat', 'players', 'table'])
  })

  it('o chat fica no canto em todas as telas (e é um dos menus do canto do computador)', () => {
    expect(TOPBAR_CORNER).toEqual(['chat'])
    expect(TOPBAR_CORNER.every((id) => TOPBAR_ASIDE.includes(id))).toBe(true)
  })
})
