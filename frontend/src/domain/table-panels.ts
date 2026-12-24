/**
 * Menus de cima da Mesa (regras puras): quais ficam fixos na barra e quais
 * ficam guardados em "Mais". Cada pessoa escolhe; a escolha vale para todas as
 * mesas em que ela tem o mesmo papel (Mestre ou jogador) e fica no navegador.
 */
import type { IconName } from '@/components/ui/AppIcon.vue'

/**
 * Desde 2026-12-24 (pedido do autor) não há mais o painel Batalha: a Vida de todos segue a ordem
 * da fila, o Mestre começa a batalha pelo botão Batalha dela e o resto fica no menu da rodada.
 * Um "battle" salvo antes (menus fixados, atalho) é ignorado ao ler.
 */
export const TABLE_PANEL_IDS = [
  'pieces',
  'sheet',
  'skills',
  'inventory',
  'combat',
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
 * Abas da Ficha: Atributos (`sheet`), Habilidades, Inventário e Combate. Desde 2026-12-13
 * (pedido do autor) Habilidades e Inventário ficam só dentro da Ficha: saíram da barra de
 * cima e de "Mais", mas os atalhos (H e I) continuam e abrem a Ficha nessa aba. Desde
 * 2026-12-14 o cartão solto da peça saiu: o Combate (dano, cura, escudo, efeitos e morte), o
 * tamanho, duplicar e tirar ficam aqui. O Mestre abre criaturas e NPCs com a aba Ficha (a
 * ficha deles) e o Combate; as peças dos outros, só com o Combate.
 */
export const SHEET_TABS = ['sheet', 'skills', 'inventory', 'combat'] as const satisfies readonly TablePanelId[]
export type SheetTab = (typeof SHEET_TABS)[number]

export const isSheetTab = (id: string | null | undefined): id is SheetTab => (SHEET_TABS as readonly (string | null | undefined)[]).includes(id)

/**
 * Abas da Mesa: Jogadores (`players`) e as configurações (`table`). Desde 2026-12-13
 * (pedido do autor) os dois ficam juntos no menu Mesa; o atalho J abre a aba Jogadores.
 */
export const TABLE_TABS = ['players', 'table'] as const satisfies readonly TablePanelId[]
export type TableTab = (typeof TABLE_TABS)[number]

export const isTableTab = (id: string | null | undefined): id is TableTab => (TABLE_TABS as readonly (string | null | undefined)[]).includes(id)

/**
 * Abas do painel Peças, lado a lado com ícone (pedido do autor em 2026-12-14, no lugar das
 * seções uma embaixo da outra): Personagens, NPCs e Bestiário. NPCs e Bestiário são só do
 * Mestre; a Criatura avulsa fica embaixo de todas. A aba "Na mesa" saiu em 2026-12-24 (o HUD
 * de Vida já lista as peças da cena).
 */
export type PiecesTab = 'characters' | 'npcs' | 'bestiary'
export const PIECES_TABS: readonly { id: PiecesTab; label: string; icon: IconName; masterOnly: boolean }[] = [
  { id: 'characters', label: 'Personagens', icon: 'user', masterOnly: false },
  { id: 'npcs', label: 'NPCs', icon: 'mask', masterOnly: true },
  { id: 'bestiary', label: 'Bestiário', icon: 'skull', masterOnly: true },
]

/** Abas do painel Peças que a pessoa vê (o jogador: só Personagens). */
export function piecesTabs(isMaster: boolean): { id: PiecesTab; label: string; icon: IconName }[] {
  return PIECES_TABS.filter((t) => isMaster || !t.masterOnly).map(({ id, label, icon }) => ({ id, label, icon }))
}

/** Menu da barra que abre cada aba (Ficha ou Mesa); os outros menus são eles mesmos. */
function parentOf<T extends string>(id: T): T | 'sheet' | 'table' {
  if (isSheetTab(id)) return 'sheet'
  if (isTableTab(id)) return 'table'
  return id
}

/** Menus da barra de cima e de "Mais" (as abas entram só pelo menu delas: Ficha e Mesa). */
export const BAR_PANEL_IDS: readonly TablePanelId[] = TABLE_PANEL_IDS.filter((id) => parentOf(id) === id)

/** É uma aba de um menu (Ficha ou Mesa): o atalho dela vale mesmo fora da barra. */
export const isPanelTab = (id: string | null | undefined): boolean => isSheetTab(id) || isTableTab(id)

/** Menu que fica aceso na barra: com a Ficha (ou a Mesa) aberta em qualquer aba, acende ela. */
export function barPanelOf<T extends string>(open: T | null): T | 'sheet' | 'table' | null {
  return open === null ? null : parentOf(open)
}

/**
 * Painel da esquerda depois de tocar num menu (ou no atalho dele): o mesmo fecha; outro
 * abre. A Ficha e a Mesa fecham com qualquer aba aberta; o atalho de uma aba troca para ela.
 */
export function nextPanel<T extends string>(open: T | null, value: T): T | null {
  if (open !== null && parentOf(value) === value && parentOf(open) === value) return null
  return open === value ? null : value
}

/**
 * Padrão: o jogador quase não usa Peças e Mesa (o Mestre é quem mais mexe). O Mestre deixa a
 * Mesa na barra, porque ela tem os Jogadores e o convite. Ajuda fica em "Mais".
 */
export const DEFAULT_PINNED: Record<PanelRole, readonly TablePanelId[]> = {
  master: ['pieces', 'sheet', 'chat', 'campaign', 'scenes', 'table'],
  player: ['sheet', 'chat', 'campaign'],
}

export const pinnedStorageKey = (role: PanelRole) => `rpgmaker.table.pinned.${role}`

const isPanelId = (value: unknown): value is TablePanelId => typeof value === 'string' && (TABLE_PANEL_IDS as readonly string[]).includes(value)

/**
 * Lê o que foi salvo (texto JSON); qualquer coisa estranha volta ao padrão do papel.
 * Uma aba salva antes de 2026-12-13 vira o menu dela (Habilidades → Ficha, Jogadores → Mesa).
 */
export function readPinned(raw: string | null, role: PanelRole): TablePanelId[] {
  if (raw === null) return [...DEFAULT_PINNED[role]]
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...DEFAULT_PINNED[role]]
    // Na ordem da barra, sem repetir
    const saved = parsed.filter(isPanelId).map(parentOf)
    return BAR_PANEL_IDS.filter((id) => saved.includes(id))
  } catch {
    return [...DEFAULT_PINNED[role]]
  }
}

/** Fixa ou tira da barra (a barra segue sempre a mesma ordem). */
export function togglePinned(pinned: readonly TablePanelId[], id: TablePanelId): TablePanelId[] {
  const next = pinned.includes(id) ? pinned.filter((p) => p !== id) : [...pinned, id]
  return BAR_PANEL_IDS.filter((p) => next.includes(p))
}

/** Separa os menus disponíveis em "na barra" e "em Mais", na ordem da barra. */
export function splitPanels<T extends { value: string }>(available: readonly T[], pinned: readonly TablePanelId[]): { bar: T[]; more: T[] } {
  const isPinned = (p: T) => (pinned as readonly string[]).includes(p.value)
  return { bar: available.filter(isPinned), more: available.filter((p) => !isPinned(p)) }
}

/** Nome de cada menu (barra de cima, "Mais" e Configurações → Atalhos). */
export const PANEL_LABELS: Record<TablePanelId, string> = {
  pieces: 'Peças',
  sheet: 'Ficha',
  skills: 'Habilidades',
  inventory: 'Inventário',
  combat: 'Combate',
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

/**
 * Menus que, no computador, ficam no canto direito da barra de cima (e não no meio): o
 * chat e a Mesa (as bolinhas de quem está online abrem a Mesa na aba Jogadores).
 */
export const TOPBAR_ASIDE: readonly TablePanelId[] = ['chat', 'table']

/**
 * Menus que ficam no canto direito em todas as telas (no celular também): o chat, para o
 * jogador não precisar rolar a fileira dos menus para achá-lo.
 */
export const TOPBAR_CORNER: readonly TablePanelId[] = ['chat']
