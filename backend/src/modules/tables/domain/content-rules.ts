import type { ContentVisibility } from '@prisma/client'

/** Conteúdos da mesa: textos e imagens que o Mestre prepara e revela. */
export const CONTENT_LIMITS = { title: 80, body: 10_000, perTable: 200 } as const

export const CONTENT_VISIBILITIES = ['ESCONDIDO', 'TODOS', 'ESCOLHIDOS'] as const satisfies readonly ContentVisibility[]

interface Viewer {
  userId: number
  isMaster: boolean
}

/** O Mestre vê tudo; o jogador, o que foi revelado para todos ou para ele. */
export function canSeeContent(content: { visibility: ContentVisibility; sharedWith: number[] }, viewer: Viewer): boolean {
  if (viewer.isMaster) return true
  if (content.visibility === 'TODOS') return true
  return content.visibility === 'ESCOLHIDOS' && content.sharedWith.includes(viewer.userId)
}

/**
 * Lista de quem vê, limpa: só jogadores da mesa, sem repetidos e só quando
 * a visibilidade é ESCOLHIDOS (nas outras, a lista fica vazia).
 */
export function normalizeSharedWith(visibility: ContentVisibility, ids: number[], playerIds: number[]): number[] {
  if (visibility !== 'ESCOLHIDOS') return []
  const players = new Set(playerIds)
  return [...new Set(ids)].filter((id) => players.has(id)).sort((a, b) => a - b)
}

/**
 * Quando o conteúdo foi revelado: escondido → null; ao sair do escondido (ou mudar
 * quem vê) é "agora", para subir na lista e avisar quem passou a ver; senão, mantém.
 */
export function nextRevealedAt(
  before: { visibility: ContentVisibility; sharedWith: number[]; revealedAt: Date | null },
  after: { visibility: ContentVisibility; sharedWith: number[] },
  now: Date,
): Date | null {
  if (after.visibility === 'ESCONDIDO') return null
  const audienceChanged = before.visibility !== after.visibility || before.sharedWith.join(',') !== after.sharedWith.join(',')
  return audienceChanged || !before.revealedAt ? now : before.revealedAt
}
