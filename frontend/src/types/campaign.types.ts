/** Quem vê um conteúdo da mesa. */
export type ContentVisibility = 'ESCONDIDO' | 'TODOS' | 'ESCOLHIDOS'

/** Conteúdo da mesa (texto em Markdown e/ou imagem) que o Mestre revela. */
export interface TableContent {
  id: number
  title: string
  body: string
  imageUrl: string | null
  /** Só o Mestre recebe (`null` para os jogadores). */
  visibility: ContentVisibility | null
  /** Jogadores que veem (ESCOLHIDOS). Só o Mestre recebe. */
  sharedWith: number[]
  revealedAt: string | null
  updatedAt: string
}

export interface ContentUpdateInput {
  title?: string
  body?: string
  visibility?: ContentVisibility
  sharedWith?: number[]
}

/** Entrada do registro da aventura (diário da mesa, escrito por todos). */
export interface JournalEntry {
  id: number
  title: string
  /** Markdown. */
  body: string
  /** `null` = a conta de quem escreveu foi excluída. */
  authorId: number | null
  authorName: string | null
  createdAt: string
  updatedAt: string
}

export interface JournalInput {
  title: string
  body: string
}
