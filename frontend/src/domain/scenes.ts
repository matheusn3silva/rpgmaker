/**
 * Cenas da mesa vistas pelo Mestre (regras puras do painel Cenas).
 *
 * Cada cena tem a sua configuração (mapa, peças, desenhos, névoa, paredes): nada passa
 * de uma para outra sozinho. Cada jogador vê uma cena só; a **principal** (`active`) é a
 * de quem o Mestre não levou para outra. A regra do servidor fica em
 * `backend/src/modules/tables/domain/scene-rules.ts`.
 */
import type { SceneSummary, TableMember } from '@/types/table.types'

export interface ScenePlayer {
  userId: number
  name: string
}

/** Jogadores da mesa (o Mestre vê todas as cenas, então não entra nas listas). */
export function tablePlayers(members: readonly TableMember[]): ScenePlayer[] {
  return members.filter((m) => m.role === 'JOGADOR').map(({ userId, name }) => ({ userId, name }))
}

/** Quem está na cena, na ordem da mesa. */
export function playersIn(scene: Pick<SceneSummary, 'playerIds'>, players: readonly ScenePlayer[]): ScenePlayer[] {
  return players.filter((p) => scene.playerIds.includes(p.userId))
}

/** Quem está em outra cena (pode ser levado para esta). */
export function playersOutside(scene: Pick<SceneSummary, 'playerIds'>, players: readonly ScenePlayer[]): ScenePlayer[] {
  return players.filter((p) => !scene.playerIds.includes(p.userId))
}

/** "Mostrar a todos" faz sentido se a cena não é a principal ou se falta alguém nela. */
export function canShowToAll(scene: Pick<SceneSummary, 'active' | 'playerIds'>, playerCount: number): boolean {
  return !scene.active || scene.playerIds.length < playerCount
}

/** "Ana", "Ana e Bruno", "Ana, Bruno e Caio" ou "nenhum jogador". */
export function namesLabel(names: readonly string[]): string {
  if (!names.length) return 'nenhum jogador'
  if (names.length === 1) return names[0]!
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
}
