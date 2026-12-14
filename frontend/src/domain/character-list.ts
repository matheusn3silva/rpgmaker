/**
 * Lista "Meus personagens" em cartões com retrato (pedido do autor em 2026-12-14, no estilo
 * da imagem de referência). Regras puras da busca e do cartão.
 */
import type { CharacterSummary } from '@/types/character.types'

/** Igual ao servidor: a busca tem até 60 letras. */
export const CHARACTER_SEARCH_MAX = 60
/** Espera de digitação antes de buscar (ms). */
export const CHARACTER_SEARCH_DELAY_MS = 300

/** O que vai para o servidor: sem os espaços das pontas; vazio = sem busca. */
export function searchQuery(text: string): string | undefined {
  const term = text.trim().slice(0, CHARACTER_SEARCH_MAX)
  return term || undefined
}

/** A linha de baixo do nome: raça e classe (o que houver). */
export function characterSubtitle(character: Pick<CharacterSummary, 'race' | 'class_name'>): string {
  return [character.race?.trim(), character.class_name].filter(Boolean).join(' · ')
}
