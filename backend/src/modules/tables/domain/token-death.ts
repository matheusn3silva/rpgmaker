/**
 * Morte na mesa (regra do autor, 2026-12-05): quando a peça fica sem Vida, o **Mestre**
 * decide se ela morreu. Vale só para a peça nesta mesa (a ficha não muda) e o Mestre
 * pode desfazer (reviver). Peça morta não muda Vida/Centelha/Brasa/escudo nem rola testes
 * até ser revivida; ela ainda pode ser movida (arrastar o corpo) e receber efeitos.
 */

export const DEAD_TOKEN = 'Essa peça está morta. O Mestre precisa revivê-la antes.'

/** Motivo para não deixar marcar/desmarcar a morte, ou `null` se pode. */
export function deathError(dead: boolean, hp: number): string | null {
  if (dead && hp > 0) return 'Só uma peça sem Vida pode morrer'
  return null
}

/** Aviso no chat (o registro da sessão). */
export function deathMessage(name: string, dead: boolean): string {
  return dead ? `${name} morreu.` : `${name} voltou à vida.`
}
