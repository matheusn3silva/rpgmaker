import type { ContentVisibility, TableContent } from '@/types/campaign.types'

/** Conteúdos da mesa: rótulos e regras puras do painel Campanha. */
export const VISIBILITY_INFO: Record<ContentVisibility, { label: string; hint: string }> = {
  ESCONDIDO: { label: 'Escondido', hint: 'Só você vê. Prepare antes da sessão e revele na hora certa.' },
  TODOS: { label: 'Todos', hint: 'Todos os jogadores da mesa veem.' },
  ESCOLHIDOS: { label: 'Jogadores escolhidos', hint: 'Só os jogadores marcados veem.' },
}

export const CONTENT_LIMITS = { title: 80, body: 10_000 } as const

/** Para quem o Mestre está mostrando: "Escondido", "Todos" ou os nomes dos jogadores. */
export function audienceLabel(content: Pick<TableContent, 'visibility' | 'sharedWith'>, names: Map<number, string>): string {
  if (content.visibility === 'ESCOLHIDOS') {
    const who = content.sharedWith.map((id) => names.get(id)).filter(Boolean)
    return who.length ? who.join(', ') : 'Ninguém'
  }
  return VISIBILITY_INFO[content.visibility ?? 'TODOS'].label
}

/**
 * Conteúdos que o jogador passou a ver desde a última lista (para avisar
 * "O Mestre revelou…"): novos ids, ou revelados de novo (revealedAt mais recente).
 */
export function newlyRevealed(before: TableContent[], after: TableContent[]): TableContent[] {
  const seen = new Map(before.map((c) => [c.id, c.revealedAt]))
  return after.filter((c) => c.revealedAt !== null && (!seen.has(c.id) || (seen.get(c.id) ?? '') < c.revealedAt))
}

/** Liga/desliga um jogador na lista de escolhidos (sem repetir, em ordem). */
export function toggleShared(ids: number[], userId: number): number[] {
  return ids.includes(userId) ? ids.filter((id) => id !== userId) : [...ids, userId].sort((a, b) => a - b)
}
