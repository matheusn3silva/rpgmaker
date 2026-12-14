import type { Prisma } from '@prisma/client'

/**
 * Filtros da lista "Meus personagens": sistema de RPG, mundo e busca pelo nome (pedido do
 * autor em 2026-12-14, junto da lista em cartões com retrato). Regras puras: sem banco.
 */

/** Maior busca aceita (letras). */
export const CHARACTER_SEARCH_MAX = 60

export interface CharacterListFilter {
  systemId?: number
  /** `0` = só as fichas sem mundo. */
  worldId?: number
  /** Parte do nome, sem diferenciar maiúsculas de minúsculas. */
  search?: string
}

/** Texto da busca: sem os espaços das pontas; vazio (ou só espaços) = sem busca. */
export function searchTerm(search: string | undefined): string | undefined {
  const term = search?.trim()
  return term || undefined
}

/** Onde buscar as fichas do usuário, com os filtros escolhidos. */
export function characterListWhere(userId: number, filter: CharacterListFilter = {}): Prisma.CharacterWhereInput {
  const term = searchTerm(filter.search)
  return {
    userId,
    ...(filter.systemId && { systemId: filter.systemId }),
    // 0 = só as fichas sem mundo
    ...(filter.worldId !== undefined && { worldId: filter.worldId || null }),
    ...(term && { name: { contains: term, mode: 'insensitive' as const } }),
  }
}
