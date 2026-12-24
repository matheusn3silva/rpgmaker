import { describe, expect, it } from 'vitest'
import {
  BAR_PANEL_IDS,
  barPanelOf,
  DEFAULT_PINNED,
  isPanelTab,
  isSheetTab,
  isTableTab,
  nextPanel,
  panelTip,
  piecesTabs,
  readPinned,
  splitPanels,
  togglePinned,
  TOPBAR_ASIDE,
  TOPBAR_CORNER,
} from '@/domain/table-panels'

describe('menus de cima da mesa', () => {
  it('padrão: o jogador não tem Peças nem Mesa na barra; o Mestre tem a Mesa (com os Jogadores)', () => {
    expect(readPinned(null, 'player')).not.toContain('pieces')
    expect(readPinned(null, 'player')).not.toContain('table')
    expect(readPinned(null, 'master')).toContain('pieces')
    expect(readPinned(null, 'master')).toContain('table')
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

  it('o painel Batalha saiu (2026-12-24): um "battle" salvo antes é ignorado', () => {
    expect(readPinned('["pieces","battle","chat"]', 'master')).toEqual(['pieces', 'chat'])
    expect(DEFAULT_PINNED.master).not.toContain('battle')
  })

  it('fixar e tirar mantém a ordem da barra', () => {
    expect(togglePinned(['chat'], 'pieces')).toEqual(['pieces', 'chat'])
    expect(togglePinned(['pieces', 'chat'], 'pieces')).toEqual(['chat'])
  })

  it('Habilidades e Inventário não ficam na barra nem em "Mais" (estão dentro da Ficha)', () => {
    expect(BAR_PANEL_IDS).toContain('sheet')
    expect(BAR_PANEL_IDS).not.toContain('skills')
    expect(BAR_PANEL_IDS).not.toContain('inventory')
    for (const role of ['master', 'player'] as const) {
      expect(readPinned(null, role)).not.toContain('skills')
      expect(readPinned(null, role)).not.toContain('inventory')
    }
    // Quem fixou os dois antes continua com o resto do que escolheu
    expect(readPinned('["sheet","skills","inventory","chat"]', 'player')).toEqual(['sheet', 'chat'])
    expect(togglePinned(['sheet'], 'skills')).toEqual(['sheet'])
  })

  it('Jogadores fica dentro da Mesa: quem tinha Jogadores na barra passa a ter a Mesa', () => {
    expect(BAR_PANEL_IDS).not.toContain('players')
    expect(BAR_PANEL_IDS).toContain('table')
    expect(readPinned('["players","chat"]', 'master')).toEqual(['chat', 'table'])
    expect(readPinned('["skills"]', 'player')).toEqual(['sheet'])
  })

  it('separa os menus em barra e "Mais"', () => {
    const available = [{ value: 'pieces' }, { value: 'chat' }, { value: 'help' }]
    expect(splitPanels(available, ['chat'])).toEqual({ bar: [{ value: 'chat' }], more: [{ value: 'pieces' }, { value: 'help' }] })
  })
})

describe('abas da Ficha', () => {
  it('Atributos, Habilidades, Inventário e Combate são abas da Ficha', () => {
    expect(isSheetTab('sheet')).toBe(true)
    expect(isSheetTab('skills')).toBe(true)
    expect(isSheetTab('inventory')).toBe(true)
    expect(isSheetTab('combat')).toBe(true)
    // O Combate também fica fora da barra e acende a Ficha
    expect(BAR_PANEL_IDS).not.toContain('combat')
    expect(barPanelOf('combat')).toBe('sheet')
    expect(isSheetTab('pieces')).toBe(false)
    expect(isSheetTab(null)).toBe(false)
  })

  it('com a Ficha aberta em qualquer aba, a Ficha fica acesa na barra', () => {
    expect(barPanelOf('skills')).toBe('sheet')
    expect(barPanelOf('inventory')).toBe('sheet')
    expect(barPanelOf('sheet')).toBe('sheet')
    expect(barPanelOf('pieces')).toBe('pieces')
    expect(barPanelOf(null)).toBeNull()
  })

  it('a Mesa tem as abas Jogadores e Mesa, como a Ficha', () => {
    expect(isTableTab('players')).toBe(true)
    expect(isTableTab('table')).toBe(true)
    expect(isTableTab('sheet')).toBe(false)
    expect(isPanelTab('players')).toBe(true)
    expect(isPanelTab('skills')).toBe(true)
    expect(isPanelTab('pieces')).toBe(false)
    expect(barPanelOf('players')).toBe('table')
    expect(nextPanel('players', 'table')).toBeNull()
    expect(nextPanel('table', 'players')).toBe('players')
    expect(nextPanel('players', 'players')).toBeNull()
    expect(nextPanel('sheet', 'players')).toBe('players')
  })

  it('a Ficha fecha de qualquer aba; o atalho de uma aba troca para ela e, de novo, fecha', () => {
    expect(nextPanel('skills', 'sheet')).toBeNull()
    expect(nextPanel('inventory', 'sheet')).toBeNull()
    expect(nextPanel('sheet', 'skills')).toBe('skills')
    expect(nextPanel('skills', 'inventory')).toBe('inventory')
    expect(nextPanel('skills', 'skills')).toBeNull()
    expect(nextPanel(null, 'inventory')).toBe('inventory')
    expect(nextPanel('pieces', 'sheet')).toBe('sheet')
    expect(nextPanel('pieces', 'pieces')).toBeNull()
  })
})

describe('barra de cima', () => {
  it('a dica mostra o atalho quando há um', () => {
    expect(panelTip('Ficha', 'F')).toBe('Ficha (atalho: F)')
    expect(panelTip('Ficha', null)).toBe('Ficha')
    expect(panelTip('Ficha', undefined)).toBe('Ficha')
  })

  it('chat e mesa ficam no canto direito (no computador)', () => {
    expect(TOPBAR_ASIDE).toEqual(['chat', 'table'])
  })

  it('o chat fica no canto em todas as telas (e é um dos menus do canto do computador)', () => {
    expect(TOPBAR_CORNER).toEqual(['chat'])
    expect(TOPBAR_CORNER.every((id) => TOPBAR_ASIDE.includes(id))).toBe(true)
  })
})

describe('abas do painel Peças (pedido do autor, 2026-12-14)', () => {
  it('o Mestre: Personagens, NPCs e Bestiário, cada uma com ícone ("Na mesa" saiu: o HUD de Vida lista as peças)', () => {
    expect(piecesTabs(true).map((t) => [t.id, t.label, t.icon])).toEqual([
      ['characters', 'Personagens', 'user'],
      ['npcs', 'NPCs', 'mask'],
      ['bestiary', 'Bestiário', 'skull'],
    ])
  })

  it('o jogador: só Personagens (NPCs e Bestiário são do Mestre)', () => {
    expect(piecesTabs(false).map((t) => t.id)).toEqual(['characters'])
  })

  it('o jogador não tem Batalha fixa na barra (a barra da batalha, sobre o mapa, abre o painel)', () => {
    expect(DEFAULT_PINNED.player).toEqual(['sheet', 'chat', 'campaign'])
  })
})
