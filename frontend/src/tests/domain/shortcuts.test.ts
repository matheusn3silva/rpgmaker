import { describe, expect, it } from 'vitest'
import { actionFor, assignShortcut, comboFromEvent, DEFAULT_SHORTCUTS, readShortcuts } from '@/domain/shortcuts'

const key = (key: string, code: string, mods: Partial<Record<'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey', boolean>> = {}) => ({
  key,
  code,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...mods,
})

describe('atalhos da mesa', () => {
  it('lê a tecla: letra em maiúscula, Alt/Shift na frente, símbolo sem o Shift', () => {
    expect(comboFromEvent(key('f', 'KeyF'))).toBe('F')
    expect(comboFromEvent(key('F', 'KeyF', { shiftKey: true }))).toBe('Shift+F')
    expect(comboFromEvent(key('ƒ', 'KeyF', { altKey: true }))).toBe('Alt+F')
    expect(comboFromEvent(key('!', 'Digit1', { shiftKey: true }))).toBe('Shift+1')
    expect(comboFromEvent(key('?', 'IntlRo', { shiftKey: true }))).toBe('?')
    expect(comboFromEvent(key('F2', 'F2'))).toBe('F2')
  })

  it('Ctrl/⌘, teclas da mesa (Esc, Enter, Espaço, setas) e modificadores sozinhos não viram atalho', () => {
    expect(comboFromEvent(key('f', 'KeyF', { ctrlKey: true }))).toBeNull()
    expect(comboFromEvent(key('f', 'KeyF', { metaKey: true }))).toBeNull()
    for (const k of ['Escape', 'Enter', ' ', 'ArrowUp', 'Tab', 'Shift', 'Alt']) expect(comboFromEvent(key(k, ''))).toBeNull()
    expect(comboFromEvent(key('PageUp', 'PageUp'))).toBeNull()
  })

  it('padrão: uma tecla para cada aba, sem repetir', () => {
    const values = Object.values(DEFAULT_SHORTCUTS)
    expect(new Set(values).size).toBe(values.length)
    expect(actionFor(DEFAULT_SHORTCUTS, 'F')).toBe('sheet')
  })

  it('lê o que foi salvo: mantém as escolhas (inclusive "sem atalho") e completa com o padrão livre', () => {
    const read = readShortcuts(JSON.stringify({ sheet: 'P', chat: null, skills: 'lixo' }))
    expect(read.sheet).toBe('P')
    expect(read.chat).toBeNull()
    expect(read.skills).toBe('H')
    // "P" era o padrão de Peças, mas já está na Ficha: Peças fica sem
    expect(read.pieces).toBeNull()
    expect(readShortcuts('{quebrado')).toEqual(DEFAULT_SHORTCUTS)
    expect(readShortcuts(null)).toEqual(DEFAULT_SHORTCUTS)
  })

  it('o atalho da Batalha (o painel saiu em 2026-12-24) não volta, e o B fica livre', () => {
    const read = readShortcuts(JSON.stringify({ battle: 'B' }))
    expect(read).not.toHaveProperty('battle')
    expect(actionFor(read, 'B')).toBeNull()
  })

  it('trocar para uma tecla já usada tira o atalho da outra aba', () => {
    const { shortcuts, displaced } = assignShortcut(DEFAULT_SHORTCUTS, 'skills', 'F')
    expect(shortcuts.skills).toBe('F')
    expect(shortcuts.sheet).toBeNull()
    expect(displaced).toBe('sheet')
    expect(assignShortcut(DEFAULT_SHORTCUTS, 'sheet', 'F').displaced).toBeNull()
    expect(assignShortcut(DEFAULT_SHORTCUTS, 'sheet', null).shortcuts.sheet).toBeNull()
  })
})
