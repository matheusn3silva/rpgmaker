import { describe, expect, it } from 'vitest'
import { DEFAULT_PINNED, readPinned, splitPanels, togglePinned } from '@/domain/table-panels'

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
