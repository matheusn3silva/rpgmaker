/**
 * Números que sobem da peça quando ela leva dano ou cura ("−5" vermelho, "+3" verde), como num
 * RPG (pedido do autor em 2026-12-24: "deixe mais dinâmica" a maneira de dar dano e curar).
 * Só aparecem para quem vê a Vida da peça: o jogador não descobre a Vida de um monstro por eles.
 */

/** O que a peça tinha (Vida, escudo e máximo), para comparar com o que chegou. */
export interface HpSnapshot {
  hp: number
  shield: number
  maxHp: number
}

export interface HpChange {
  kind: 'damage' | 'heal'
  amount: number
}

/** Quanto tempo o número fica na tela (ms). */
export const HP_FLOAT_MS = 1400

/**
 * Dano (Vida + escudo caíram) ou cura (a Vida subiu). `null` = nada a mostrar: a peça é nova, quem
 * olha não vê a Vida, ou o máximo mudou junto (um efeito que muda a Vida máxima leva a atual com ele:
 * não é cura nem dano).
 */
export function hpChange(before: HpSnapshot | null, after: HpSnapshot | null): HpChange | null {
  if (!before || !after || before.maxHp !== after.maxHp) return null
  const lost = before.hp + before.shield - (after.hp + after.shield)
  if (lost > 0) return { kind: 'damage', amount: lost }
  if (after.hp > before.hp) return { kind: 'heal', amount: after.hp - before.hp }
  return null
}

/** "−5" / "+3". */
export const hpChangeLabel = (change: HpChange) => (change.kind === 'damage' ? `−${change.amount}` : `+${change.amount}`)
