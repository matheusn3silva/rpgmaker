/**
 * Regras dos Mundos (puras, sem banco). Um mundo é do Mestre que o criou: só ele edita,
 * exclui e põe mesas nele. Quem joga numa mesa do mundo lê o livro dele.
 */

export const WORLD_LIMITS = {
  name: 60,
  description: 300,
  /** Livro do mundo (Markdown). */
  lore: 20_000,
  /** Mundos por usuário. */
  perUser: 50,
} as const

export const WORLD_NOT_FOUND = 'Mundo não encontrado'
export const NOT_MY_WORLD = 'Escolha um mundo seu'

interface WorldLike {
  ownerId: number
}

export const WorldPolicy = {
  isOwner: (world: WorldLike, userId: number) => world.ownerId === userId,

  /** Editar, excluir e pôr mesas no mundo: só o dono. */
  canEdit: (world: WorldLike, userId: number) => world.ownerId === userId,

  /** Ver (ler o livro): o dono e quem joga numa mesa do mundo; os outros nem sabem que ele existe. */
  canView: (world: WorldLike, userId: number, playsInWorld: boolean) => world.ownerId === userId || playsInWorld,

  /**
   * Mundo que a mesa pode receber: nenhum (`null`), o que ela já tem, ou um do Mestre.
   * Devolve o erro, se houver.
   */
  tableWorldError(world: WorldLike | null, userId: number, currentWorldId: number | null, worldId: number | null): string | null {
    if (worldId === null || worldId === currentWorldId) return null
    if (!world || world.ownerId !== userId) return NOT_MY_WORLD
    return null
  },
}

/** Ordem da lista: os seus primeiro, depois os das mesas onde você joga; cada grupo por nome. */
export function sortWorlds<T extends { isMine: boolean; name: string }>(worlds: T[]): T[] {
  return [...worlds].sort((a, b) => Number(b.isMine) - Number(a.isMine) || a.name.localeCompare(b.name, 'pt-BR'))
}
