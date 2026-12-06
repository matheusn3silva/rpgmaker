/**
 * Cor de cada pessoa no chat da mesa (regra pura). O Mestre fica sempre em latão;
 * os jogadores recebem as cores na ordem em que aparecem na mesa, então duas pessoas
 * só repetem a cor a partir do 9º jogador. As classes são fixas (o Tailwind precisa
 * vê-las escritas) e usam só tokens do tema: funcionam no claro, no escuro e no roxo.
 */
import type { TableRole } from '@/types/table.types'

export interface ChatColor {
  /** Faixa à esquerda da mensagem. */
  border: string
  /** Nome de quem escreveu. */
  text: string
}

export const MASTER_COLOR: ChatColor = { border: 'border-l-accent', text: 'text-accent' }

export const PLAYER_COLORS: readonly ChatColor[] = [
  { border: 'border-l-lumen', text: 'text-lumen' },
  { border: 'border-l-ember', text: 'text-ember' },
  { border: 'border-l-soul', text: 'text-soul' },
  { border: 'border-l-success', text: 'text-success' },
  { border: 'border-l-vitality', text: 'text-vitality' },
  { border: 'border-l-spark', text: 'text-spark' },
  { border: 'border-l-shard', text: 'text-shard' },
  { border: 'border-l-ashen', text: 'text-ashen' },
]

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
