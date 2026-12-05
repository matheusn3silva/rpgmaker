/**
 * Valores que saem dos atributos (PDF "Atributos" do sistema RPG Maker).
 * Espelha `backend/src/modules/characters/domain/derived-stats.ts`, que é quem salva:
 * aqui é só a prévia na tela. As duas versões precisam ficar iguais.
 */
import type { CharacterAttributes } from '@/types/character.types'

/** Vida (PV) = (CON + TAM) / 2, para baixo. */
export function maxVitality(a: Pick<CharacterAttributes, 'constitution' | 'size'>): number {
  return Math.floor((num(a.constitution) + num(a.size)) / 2)
}

/** Movimento: FOR e DES < TAM → 7; FOR e DES > TAM → 9; senão 8. */
export function movement(a: Pick<CharacterAttributes, 'strength' | 'dexterity' | 'size'>): number {
  const [str, dex, size] = [num(a.strength), num(a.dexterity), num(a.size)]
  if (str > size && dex > size) return 9
  if (str < size && dex < size) return 7
  return 8
}

/** Alma = POD × 12. */
export const SOUL_PER_POWER = 12

export function soul(a: Pick<CharacterAttributes, 'power'>): number {
  return num(a.power) * SOUL_PER_POWER
}

export interface DamageBonus {
  /** `-2`, `-1`, `+1d4`, `+2d6`… `null` = nenhum. */
  damageBonus: string | null
  /** Corpo (manobras de luta e perseguições). */
  build: number
}

const DAMAGE_TABLE: readonly { max: number; damageBonus: string | null; build: number }[] = [
  { max: 12, damageBonus: '-2', build: -2 },
  { max: 16, damageBonus: '-1', build: -1 },
  { max: 24, damageBonus: null, build: 0 },
  { max: 32, damageBonus: '+1d4', build: 1 },
  { max: 40, damageBonus: '+1d6', build: 2 },
  { max: 56, damageBonus: '+2d6', build: 3 },
  { max: 72, damageBonus: '+3d6', build: 4 },
  { max: 88, damageBonus: '+4d6', build: 5 },
  { max: 104, damageBonus: '+5d6', build: 6 },
]

/** Dano Extra e Corpo pela tabela de FOR + TAM (+1d6 e +1 a cada 16 pontos acima de 104). */
export function damageBonus(a: Pick<CharacterAttributes, 'strength' | 'size'>): DamageBonus {
  const total = num(a.strength) + num(a.size)
  const row = DAMAGE_TABLE.find((r) => total <= r.max)
  if (row) return { damageBonus: row.damageBonus, build: row.build }
  const extra = Math.ceil((total - 104) / 16)
  return { damageBonus: `+${5 + extra}d6`, build: 6 + extra }
}

/** Texto do Dano Extra para a tela ("Nenhum" quando não há). */
export function damageBonusLabel(bonus: string | null): string {
  return bonus ?? 'Nenhum'
}

/** Pontos sugeridos para distribuir entre os 8 atributos (PDF). */
export const ATTRIBUTE_ARRAY = [8, 10, 10, 10, 12, 12, 14, 16] as const
export const ATTRIBUTE_ARRAY_TOTAL = ATTRIBUTE_ARRAY.reduce((sum, v) => sum + v, 0)

/** Tabela de TAM → altura e peso (TAM 8 a 22, de 2 em 2). */
const SIZE_TABLE: Record<number, { height: string; weight: string }> = {
  8: { height: '1,40–1,50 m', weight: '50–60 kg' },
  10: { height: '1,50–1,60 m', weight: '60–70 kg' },
  12: { height: '1,60–1,70 m', weight: '70–80 kg' },
  14: { height: '1,70–1,80 m', weight: '80–90 kg' },
  16: { height: '1,80–1,90 m', weight: '90–100 kg' },
  18: { height: '1,90–2,00 m', weight: '100–110 kg' },
  20: { height: '2,00–2,10 m', weight: '110–120 kg' },
  22: { height: '2,10–2,20 m', weight: '120–130 kg' },
}

/** Altura e peso típicos de um TAM (valores ímpares usam a linha de baixo). `null` fora da tabela. */
export function sizeHint(size: number): string | null {
  const row = SIZE_TABLE[Math.floor(num(size) / 2) * 2]
  return row ? `${row.height} · ${row.weight}` : null
}

function num(value: unknown): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** Linhas da tabela de Dano Extra e Corpo, para o livro de regras ("25–32 → +1d4, Corpo 1"). */
export function damageTableRows(): { range: string; damageBonus: string; build: string }[] {
  let min = 2
  const rows = DAMAGE_TABLE.map((r) => {
    const row = { range: `${min}–${r.max}`, damageBonus: damageBonusLabel(r.damageBonus), build: String(r.build) }
    min = r.max + 1
    return row
  })
  return [...rows, { range: 'Acima de 104', damageBonus: '+1d6 a cada 16 pontos', build: '+1 a cada 16 pontos' }]
}

/** Linhas da tabela de Tamanho (altura e peso), para o livro de regras. */
export function sizeTableRows(): { size: number; height: string; weight: string }[] {
  return Object.entries(SIZE_TABLE).map(([size, r]) => ({ size: Number(size), ...r }))
}
