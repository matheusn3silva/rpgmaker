/**
 * Cor de cada pessoa no chat da mesa (regra pura). O Mestre fica sempre em dourado;
 * os jogadores recebem as cores na ordem em que aparecem na mesa, então duas pessoas
 * só repetem a cor a partir do 9º jogador.
 *
 * As cores são variáveis CSS (`--chat-*`, no fim de main.css), com um tom para o tema
 * claro e outro para os escuros, escolhidos pelo contraste (pedido do autor: as cores
 * antigas, dos tokens do tema, ficavam fracas demais). O chat usa a cor no avatar com a
 * inicial e no nome (`.chat-avatar`, `.chat-name`); o Mestre tem a coroa dourada.
 */
import type { TableRole } from '@/types/table.types'

/** Valor CSS da cor (ex.: `var(--chat-1)`). */
export type ChatColor = string

export const MASTER_COLOR: ChatColor = 'var(--chat-master)'

export const PLAYER_COLORS: readonly ChatColor[] = Array.from({ length: 8 }, (_, i) => `var(--chat-${i + 1})`)

/** Quem saiu da mesa (ou ainda não carregou): cor pelo id, sempre a mesma. */
const byId = (userId: number) => PLAYER_COLORS[Math.abs(userId) % PLAYER_COLORS.length]!

/** Mapa `userId → cor` para todos os membros da mesa. */
export function chatColors(members: readonly { userId: number; role: TableRole }[]): Map<number, ChatColor> {
  const colors = new Map<number, ChatColor>()
  let next = 0
  for (const m of members) {
    if (m.role === 'MESTRE') colors.set(m.userId, MASTER_COLOR)
    else colors.set(m.userId, PLAYER_COLORS[next++ % PLAYER_COLORS.length]!)
  }
  return colors
}

export function chatColorOf(colors: Map<number, ChatColor>, userId: number): ChatColor {
  return colors.get(userId) ?? byId(userId)
}
