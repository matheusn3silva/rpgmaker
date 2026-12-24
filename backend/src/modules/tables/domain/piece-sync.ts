/**
 * Criatura do bestiário ou NPC salvos fora da mesa: as peças deles seguem a ficha, como as dos
 * personagens (pedido do autor em 2026-12-24: "verifique se a atualização das fichas de monstros,
 * NPCs e chefes atualiza na mesa igual o personagem"; ele escolheu "tudo").
 *
 * - **Nome:** "Lobo" vira "Lobisomem" e as cópias numeradas acompanham ("Lobo 2" → "Lobisomem 2").
 *   Uma peça com outro nome (que não é o antigo nem o antigo numerado) fica como está.
 * - **Vitalidade máxima e DES:** as novas; a Vida atual não passa do novo máximo (cheia continua cheia).
 */

/** Maior nome de peça (igual ao do banco). */
const NAME_MAX = 50

/** O nome da peça depois de a criatura/NPC trocar de nome. */
export function renamedPiece(tokenName: string, oldName: string, newName: string): string {
  if (oldName === newName) return tokenName
  if (tokenName === oldName) return newName.slice(0, NAME_MAX)
  const prefix = `${oldName} `
  if (tokenName.startsWith(prefix) && /^\d+$/.test(tokenName.slice(prefix.length))) {
    return `${newName} ${tokenName.slice(prefix.length)}`.slice(0, NAME_MAX)
  }
  return tokenName
}

/** A Vida atual com o novo máximo (`null` = cheia continua cheia; nunca passa do máximo). */
export function hpWithinMax(hp: number | null, max: number): number | null {
  return hp === null ? null : Math.min(hp, max)
}
