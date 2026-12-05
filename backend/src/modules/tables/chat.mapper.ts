import type { Prisma } from '@prisma/client'
import type { RollResult } from './domain/dice'

/** O que cada mensagem carrega do banco. */
export const MESSAGE_INCLUDE = { author: { select: { id: true, name: true } } } satisfies Prisma.TableMessageInclude

type MessageRow = Prisma.TableMessageGetPayload<{ include: typeof MESSAGE_INCLUDE }>

/** Mensagem do chat como o frontend recebe. `roll` só existe nas rolagens. */
export function toChatMessage(row: MessageRow) {
  return {
    id: row.id,
    text: row.text,
    roll: (row.roll as unknown as RollResult | null) ?? null,
    characterName: row.characterName,
    authorId: row.author.id,
    authorName: row.author.name,
    createdAt: row.createdAt,
  }
}

export type ChatMessage = ReturnType<typeof toChatMessage>
