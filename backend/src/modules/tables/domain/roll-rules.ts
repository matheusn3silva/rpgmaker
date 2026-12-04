/**
 * Como cada coisa da ficha vira uma rolagem. **Modelo provisório** (decisão D3
 * em aberto): fica tudo aqui para o autor ajustar num lugar só.
 *
 * Perícia: o jogador escolhe o dado e soma o valor da perícia → `1dX + valor`.
 */
export const ROLL_DICE = [4, 6, 8, 10, 12, 20, 100] as const
export const DEFAULT_ROLL_DIE = 20

export function isRollDie(sides: number): boolean {
  return (ROLL_DICE as readonly number[]).includes(sides)
}

/** Fórmula da rolagem de uma perícia. */
export function proficiencyFormula(value: number, sides: number): string {
  if (value > 0) return `1d${sides}+${value}`
  if (value < 0) return `1d${sides}-${Math.abs(value)}`
  return `1d${sides}`
}
