/**
 * Regras dos Mundos (puras, sem banco). Um mundo é do Mestre que o criou: só ele edita,
 * exclui e põe mesas e criaturas nele. Quem joga numa mesa do mundo lê o livro dele e
 * pode pôr as suas fichas nele. A mesa de um mundo só aceita fichas e criaturas desse
 * mundo (ou sem mundo).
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
export const UNUSABLE_WORLD = 'Escolha um mundo seu ou de uma mesa onde você joga'
export const OTHER_WORLD_CHARACTER = 'Este personagem é de outro mundo. A mesa só aceita fichas do mundo dela (ou sem mundo).'
export const OTHER_WORLD_CREATURE = 'Esta criatura é de outro mundo. A mesa só aceita criaturas do mundo dela (ou sem mundo).'
export const OTHER_WORLD_NPC = 'Este NPC é de outro mundo. A mesa só aceita NPCs do mundo dela (ou sem mundo).'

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
   * Mundo que uma mesa ou uma criatura pode receber: nenhum (`null`), o que ela já tem,
   * ou um mundo de quem pede. Devolve o erro, se houver.
   */
  ownedWorldError(world: WorldLike | null, userId: number, currentWorldId: number | null, worldId: number | null): string | null {
    if (worldId === null || worldId === currentWorldId) return null
    if (!world || world.ownerId !== userId) return NOT_MY_WORLD
    return null
  },

  /**
   * Mundo que uma ficha pode receber: nenhum, o que ela já tem, um seu ou o de uma mesa
   * onde você joga (`playsInWorld`).
   */
  sheetWorldError(world: WorldLike | null, userId: number, playsInWorld: boolean, currentWorldId: number | null, worldId: number | null): string | null {
    if (worldId === null || worldId === currentWorldId) return null
    if (!world || !WorldPolicy.canView(world, userId, playsInWorld)) return UNUSABLE_WORLD
    return null
  },

  /** A ficha ou a criatura cabe na mesa: uma das duas sem mundo, ou o mesmo mundo. */
  fitsTable: (tableWorldId: number | null, itemWorldId: number | null) => tableWorldId === null || itemWorldId === null || tableWorldId === itemWorldId,
}

/** Ordem da lista: os seus primeiro, depois os das mesas onde você joga; cada grupo por nome. */
export function sortWorlds<T extends { isMine: boolean; name: string }>(worlds: T[]): T[] {
  return [...worlds].sort((a, b) => Number(b.isMine) - Number(a.isMine) || a.name.localeCompare(b.name, 'pt-BR'))
}
