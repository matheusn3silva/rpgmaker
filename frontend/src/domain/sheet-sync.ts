/**
 * Ficha da mesa em tempo real: quando recarregar a Ficha aberta ao chegar o aviso `sheet:changed`.
 */

/** Aviso `sheet:changed` do servidor. */
export interface SheetChangedNotice {
  characterId: number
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
