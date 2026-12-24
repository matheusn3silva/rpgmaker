/**
 * Atalhos de teclado da Mesa (regras puras): uma tecla abre ou fecha cada aba
 * (menu de cima). Cada pessoa troca os seus em Configurações → Atalhos; ficam no
 * navegador (`SHORTCUTS_KEY`). Não valem enquanto se digita (chat, fichas…).
 *
 * Formato do atalho: a tecla em maiúscula, com `Alt+` e/ou `Shift+` na frente
 * (`F`, `Shift+F`, `Alt+2`, `?`, `F2`). Ctrl/⌘ ficam de fora (o navegador usa:
 * Ctrl+F, Ctrl+W…), e Esc, Enter, Tab, Espaço e as setas já têm função na mesa.
 */
import { TABLE_PANEL_IDS, type TablePanelId } from './table-panels'

export type Shortcuts = Record<TablePanelId, string | null>

export const SHORTCUTS_KEY = 'rpgmaker.shortcuts'

/**
 * Padrão: a inicial do nome quando dá (Peças, Ficha, Habilidades, Inventário, Chat, Jogadores,
 * Mesa). Combate usa o X (as espadas cruzadas): o C é do Chat. O B (Batalha) saiu com o painel
 * Batalha, em 2026-12-24.
 */
export const DEFAULT_SHORTCUTS: Readonly<Shortcuts> = {
  pieces: 'P',
  sheet: 'F',
  skills: 'H',
  inventory: 'I',
  combat: 'X',
  chat: 'C',
  players: 'J',
  campaign: 'A',
  scenes: 'E',
  table: 'M',
  help: '?',
}

/** Teclas que não podem virar atalho (já têm função na mesa ou nos campos). */
const RESERVED = new Set(['Escape', 'Enter', 'Tab', ' ', 'Spacebar', 'Backspace', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
const MODIFIERS = new Set(['Shift', 'Alt', 'AltGraph', 'Control', 'Meta', 'CapsLock', 'OS'])

type KeyLike = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>

/**
 * Atalho de uma tecla apertada, ou `null` se ela não pode ser atalho.
 * Letras e números vêm do `code` (a posição da tecla), então Alt e Shift não as
 * trocam por outros caracteres; o Shift só conta em letras, números e F1–F12
 * (em símbolos como `?`, ele já faz parte da tecla).
 */
export function comboFromEvent(event: KeyLike): string | null {
  if (event.ctrlKey || event.metaKey) return null
  if (MODIFIERS.has(event.key) || RESERVED.has(event.key)) return null
  const letter = /^Key([A-Z])$/.exec(event.code ?? '')?.[1]
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(event.code ?? '')?.[1]
  let name: string
  let shiftCounts = true
  if (letter) name = letter
  else if (digit) name = digit
  else if (/^F([1-9]|1[0-2])$/.test(event.key)) name = event.key
  else if (event.key.length === 1) {
    name = event.key.toUpperCase()
    shiftCounts = false
  } else return null
  return `${event.altKey ? 'Alt+' : ''}${event.shiftKey && shiftCounts ? 'Shift+' : ''}${name}`
}

/** Parece um atalho válido (para ler o que foi salvo)? */
export function isCombo(value: unknown): value is string {
  return typeof value === 'string' && /^(Alt\+)?(Shift\+)?([A-Z0-9]|F([1-9]|1[0-2])|[^\sA-Za-z0-9+])$/.test(value)
}

/** Lê o que foi salvo; o que faltar (ou estiver estragado) volta ao padrão, sem repetir tecla. */
export function readShortcuts(raw: string | null): Shortcuts {
  let saved: Record<string, unknown> = {}
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) saved = parsed as Record<string, unknown>
  } catch {
    saved = {}
  }
  const result = {} as Shortcuts
  const used = new Set<string>()
  // 1º o que a pessoa escolheu (inclusive "sem atalho"), depois os padrões que ainda estão livres
  for (const id of TABLE_PANEL_IDS) {
    const value = saved[id]
    if (value === null) result[id] = null
    else if (isCombo(value) && !used.has(value)) {
      result[id] = value
      used.add(value)
    }
  }
  for (const id of TABLE_PANEL_IDS) {
    if (id in result) continue
    const fallback = DEFAULT_SHORTCUTS[id]
    result[id] = fallback && !used.has(fallback) ? fallback : null
    if (result[id]) used.add(result[id]!)
  }
  return result
}

/** Aba ligada a este atalho (ou nenhuma). */
export function actionFor(shortcuts: Shortcuts, combo: string): TablePanelId | null {
  return TABLE_PANEL_IDS.find((id) => shortcuts[id] === combo) ?? null
}

/**
 * Liga o atalho a uma aba. Se outra aba usava a mesma tecla, ela fica sem atalho
 * (`displaced`), para nunca haver duas abas na mesma tecla.
 */
export function assignShortcut(shortcuts: Shortcuts, id: TablePanelId, combo: string | null): { shortcuts: Shortcuts; displaced: TablePanelId | null } {
  const displaced = combo ? actionFor(shortcuts, combo) : null
  const next = { ...shortcuts, [id]: combo }
  if (displaced && displaced !== id) next[displaced] = null
  return { shortcuts: next, displaced: displaced === id ? null : displaced }
}
