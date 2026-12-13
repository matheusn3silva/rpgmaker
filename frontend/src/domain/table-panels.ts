/**
 * Menus de cima da Mesa (regras puras): quais ficam fixos na barra e quais
 * ficam guardados em "Mais". Cada pessoa escolhe; a escolha vale para todas as
 * mesas em que ela tem o mesmo papel (Mestre ou jogador) e fica no navegador.
 */
export const TABLE_PANEL_IDS = [
  'pieces',
  'battle',
  'sheet',
  'skills',
  'inventory',
  'chat',
  'players',
  'campaign',
  'scenes',
  'table',
  'help',
] as const

export type TablePanelId = (typeof TABLE_PANEL_IDS)[number]
export type PanelRole = 'master' | 'player'

/**
 * Padrão: o jogador quase não usa Peças, Jogadores e Mesa (o Mestre é quem mais
 * mexe); o Mestre configura a mesa poucas vezes. Ajuda fica em "Mais" para os dois.
 */
export const DEFAULT_PINNED: Record<PanelRole, readonly TablePanelId[]> = {
  master: ['pieces', 'battle', 'sheet', 'skills', 'inventory', 'chat', 'players', 'campaign', 'scenes'],
  player: ['battle', 'sheet', 'skills', 'inventory', 'chat', 'campaign'],
}

export const pinnedStorageKey = (role: PanelRole) => `rpgmaker.table.pinned.${role}`

const isPanelId = (value: unknown): value is TablePanelId => typeof value === 'string' && (TABLE_PANEL_IDS as readonly string[]).includes(value)

/** Lê o que foi salvo (texto JSON); qualquer coisa estranha volta ao padrão do papel. */
export function readPinned(raw: string | null, role: PanelRole): TablePanelId[] {
  if (raw === null) return [...DEFAULT_PINNED[role]]
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...DEFAULT_PINNED[role]]
    // Na ordem da barra, sem repetir
    return TABLE_PANEL_IDS.filter((id) => parsed.filter(isPanelId).includes(id))
  } catch {
    return [...DEFAULT_PINNED[role]]
  }
}

/** Fixa ou tira da barra (a barra segue sempre a mesma ordem). */
export function togglePinned(pinned: readonly TablePanelId[], id: TablePanelId): TablePanelId[] {
  const next = pinned.includes(id) ? pinned.filter((p) => p !== id) : [...pinned, id]
  return TABLE_PANEL_IDS.filter((p) => next.includes(p))
}

/** Separa os menus disponíveis em "na barra" e "em Mais", na ordem da barra. */
export function splitPanels<T extends { value: string }>(available: readonly T[], pinned: readonly TablePanelId[]): { bar: T[]; more: T[] } {
  const isPinned = (p: T) => (pinned as readonly string[]).includes(p.value)
  return { bar: available.filter(isPinned), more: available.filter((p) => !isPinned(p)) }
}

/** Nome de cada menu (barra de cima, "Mais" e Configurações → Atalhos). */
export const PANEL_LABELS: Record<TablePanelId, string> = {
  pieces: 'Peças',
  battle: 'Batalha',
  sheet: 'Ficha',
  skills: 'Habilidades',
  inventory: 'Inventário',
  chat: 'Chat',
  players: 'Jogadores',
  campaign: 'Campanha',
  scenes: 'Cenas',
  table: 'Mesa',
  help: 'Ajuda',
}

/** Menus que só o Mestre vê. */
export const MASTER_ONLY_PANELS: readonly TablePanelId[] = ['scenes']

/** Dica de um menu com o atalho: "Ficha (atalho: F)"; sem atalho, só o nome. */
export function panelTip(label: string, shortcut: string | null | undefined): string {
  return shortcut ? `${label} (atalho: ${shortcut})` : label
}

/** Menus que, no computador, ficam no canto direito da barra de cima (e não no meio). */
export const TOPBAR_ASIDE: readonly TablePanelId[] = ['chat', 'players', 'table']

/**
 * Menus que ficam no canto direito em todas as telas (no celular também): o chat, para o
 * jogador não precisar rolar a fileira dos menus para achá-lo.
 */
export const TOPBAR_CORNER: readonly TablePanelId[] = ['chat']
