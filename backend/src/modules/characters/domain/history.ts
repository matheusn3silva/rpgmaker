/**
 * Regras da história do personagem (texto em Markdown, escrito aos poucos ou colado de um
 * documento). Uma campanha longa passa fácil de 200 mil caracteres.
 */

/** Tamanho máximo da história, em caracteres (cabe com folga no `JSON_BODY_LIMIT`, app.setup.ts). */
export const HISTORY_MAX = 1_000_000

/** Quanto da história vai na lista de personagens: o cartão mostra só uma linha dela. */
export const HISTORY_SUMMARY_MAX = 1_000

/** Começo da história para a lista (a história inteira só vai na ficha do personagem). */
export function historySummary(history: string | null): string | null {
  return history === null ? null : history.slice(0, HISTORY_SUMMARY_MAX)
}
