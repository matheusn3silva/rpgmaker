/**
 * Duração da sessão (o JWT e o cookie expiram juntos): 12h, para cobrir uma
 * sessão de jogo longa sem pedir login no meio. Pedido do autor em 2026-12-05.
 */
export const SESSION_TTL_HOURS = 12
export const SESSION_TTL_SECONDS = SESSION_TTL_HOURS * 60 * 60
