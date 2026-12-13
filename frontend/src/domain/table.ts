/**
 * Regras de interface da Mesa (puras, sem Vue): papéis, código e link de convite.
 * O backend aceita o código com ou sem hífen e em minúsculas; aqui só
 * formatamos para exibir e extraímos o código do que o jogador colar.
 */
import type { BadgeTone } from '@/components/ui/BaseBadge.vue'
import type { TableRole } from '@/types/table.types'

export const TABLE_ROLES: Record<TableRole, { label: string; tone: BadgeTone }> = {
  MESTRE: { label: 'Mestre', tone: 'accent' },
  JOGADOR: { label: 'Jogador', tone: 'neutral' },
}

/** Caminho da tela que entra na mesa pelo convite. */
export const JOIN_PATH = '/join'

/** "K7PX2QMA" → "K7PX-2QMA" (mais fácil de ditar na mesa). */
export function formatInviteCode(code: string): string {
  const clean = code.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  return clean.length === 8 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean
}

/** Link completo para mandar aos jogadores (WhatsApp, Discord…). */
export function inviteLink(code: string, origin: string): string {
  return `${origin.replace(/\/+$/, '')}${JOIN_PATH}/${code}`
}

/**
 * Aceita o que o jogador colar no campo "Entrar com código":
 * o código ("k7px-2qma") ou o link inteiro ("https://…/join/K7PX2QMA").
 * Devolve o código limpo, ou `null` se não houver nada aproveitável.
 */
export function parseInviteInput(input: string): string | null {
  const trimmed = input.trim()
  const fromLink = trimmed.match(/\/join\/([A-Za-z0-9-]+)/)
  const raw = fromLink ? fromLink[1]! : trimmed
  const code = raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  return code.length >= 4 && code.length <= 16 ? code : null
}

/** "1 membro" / "3 membros". */
export function memberCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'membro' : 'membros'}`
}

/**
 * Quem está com a mesa aberta agora, para as bolinhas da barra de cima: os membros
 * online na ordem da mesa (o Mestre primeiro), até `max`; o resto vira "+N".
 */
export function onlinePresence<M extends { userId: number; role: TableRole }>(
  members: readonly M[],
  online: readonly number[],
  max = 4,
): { shown: M[]; extra: number; total: number } {
  const ids = new Set(online)
  const here = members.filter((m) => ids.has(m.userId)).sort((a, b) => Number(b.role === 'MESTRE') - Number(a.role === 'MESTRE'))
  return { shown: here.slice(0, max), extra: Math.max(0, here.length - max), total: here.length }
}

/** Inicial do nome para a bolinha (ignora espaços; sem nome, "?"). */
export function initialOf(name: string): string {
  return name.trim().charAt(0).toLocaleUpperCase('pt-BR') || '?'
}
