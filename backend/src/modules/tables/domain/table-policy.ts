import type { TableRole } from '@prisma/client'

/**
 * Quem pode fazer o quê numa mesa.
 * O Mestre gerencia tudo (nome, convite, membros, excluir); o Jogador só
 * cuida da própria participação (escolher personagem, sair).
 */
export const TablePolicy = {
  canManage: (role: TableRole) => role === 'MESTRE',
  /** O Mestre não "sai" da mesa: ele a exclui (senão a mesa ficaria sem dono). */
  canLeave: (role: TableRole) => role !== 'MESTRE',
  /** Só o Mestre vê o código de convite. */
  canSeeInvite: (role: TableRole) => role === 'MESTRE',
  /** O Mestre move qualquer peça; o Jogador, só a do próprio personagem. */
  canMoveToken: (role: TableRole, ownsCharacter: boolean) => role === 'MESTRE' || ownsCharacter,
}
