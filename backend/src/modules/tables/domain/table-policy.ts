import type { TableRole } from '@prisma/client'

/**
 * Quem pode fazer o quê numa mesa.
 * O Mestre gerencia tudo (nome, regra, convite, membros, criaturas, todas as
 * peças e desenhos); o Jogador cuida das próprias peças e dos próprios desenhos.
 */
export const TablePolicy = {
  canManage: (role: TableRole) => role === 'MESTRE',
  /** O Mestre não "sai" da mesa: ele a exclui (senão a mesa ficaria sem dono). */
  canLeave: (role: TableRole) => role !== 'MESTRE',
  /** Só o Mestre vê o código de convite. */
  canSeeInvite: (role: TableRole) => role === 'MESTRE',
  /** Mover, mudar a Vida/Centelha e tirar a peça: o Mestre faz com todas; o Jogador, com as suas. */
  canControlToken: (role: TableRole, ownsToken: boolean) => role === 'MESTRE' || ownsToken,
  /**
   * Dano, cura e efeitos: qualquer pessoa da mesa, em qualquer peça que ela vê (decisão do
   * autor em 2026-12-13: esperar o Mestre tirar a Vida dos monstros travava a sessão).
   * O escudo, a Vida digitada e o resto da peça continuam com `canControlToken`.
   */
  canAffectToken: (role: TableRole) => role === 'MESTRE' || role === 'JOGADOR',
  /** Criaturas e NPCs são do Mestre. */
  canAddCreature: (role: TableRole) => role === 'MESTRE',
  /** Apagar um desenho: o autor ou o Mestre. */
  canEraseDrawing: (role: TableRole, isAuthor: boolean) => role === 'MESTRE' || isAuthor,
  /** Limpar todos os desenhos de uma vez: só o Mestre. */
  canClearDrawings: (role: TableRole) => role === 'MESTRE',
}
