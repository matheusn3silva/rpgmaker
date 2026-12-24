/**
 * Ficha da mesa em tempo real: quando recarregar a Ficha aberta ao chegar o aviso `sheet:changed`.
 */

/**
 * Aviso `sheet:changed` do servidor: de um personagem (`characterId`) ou, desde 2026-12-24, de uma
 * criatura do bestiário (`creatureId`) ou de um NPC (`npcId`) salvos fora da mesa.
 */
export interface SheetChangedNotice {
  characterId?: number
  creatureId?: number
  npcId?: number
  byUserId: number
  /** A ficha foi salva na tela do personagem (fora da mesa). */
  fromEditor?: boolean
}

/**
 * Espera para juntar os avisos de um salvamento: na tela do personagem, a ficha, cada habilidade
 * e a foto são salvas uma depois da outra, e cada uma avisa a mesa.
 */
export const SHEET_RELOAD_DELAY_MS = 300

/**
 * A Ficha aberta recarrega quando o aviso é do personagem dela. O que você muda na própria mesa
 * já aparece no painel; o que é salvo na tela do personagem (`fromEditor`) recarrega até para quem
 * salvou, porque a mesa pode estar aberta noutra aba ou noutro aparelho.
 */
export function shouldReloadSheet(notice: SheetChangedNotice, view: { myId?: number | null; openCharacterId: number | null }): boolean {
  if (view.openCharacterId === null || notice.characterId !== view.openCharacterId) return false
  return notice.fromEditor === true || notice.byUserId !== view.myId
}

/**
 * Ficha de criatura ou de NPC salva (no bestiário ou na tela do NPC): qual lista do Mestre
 * recarregar (a Ficha da peça e o painel Peças leem dela). As peças em si chegam por `token:updated`.
 * Só o Mestre tem essas listas: para os jogadores, `null`.
 */
export function pieceListToReload(notice: SheetChangedNotice, isMaster: boolean): 'creatures' | 'npcs' | null {
  if (!isMaster) return null
  if (notice.creatureId !== undefined) return 'creatures'
  if (notice.npcId !== undefined) return 'npcs'
  return null
}
