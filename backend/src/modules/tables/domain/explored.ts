import { BOARD_LIMIT } from './board-rules'

/**
 * Penumbra: o que um jogador já viu numa cena com névoa. O mapa dessas casas
 * continua à vista (mais escuro); as peças, não.
 *
 * Guardado como faixas de casas numa lista plana `[y, x0, x1, y, x0, x1, …]`
 * (x0..x1 inclusive), ordenadas por linha e coluna, sem sobreposição: uma sala
 * inteira vira poucas faixas. O navegador calcula o que as peças enxergam e
 * manda só as casas novas (mesmo formato).
 */
export const EXPLORED_LIMITS = {
  /** Faixas por envio. */
  spansPerRequest: 3000,
  /** Faixas guardadas por jogador e cena (passou disso, o novo não é guardado). */
  spans: 10_000,
} as const

type Rows = Map<number, [number, number][]>

const isCell = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && Math.abs(n) <= BOARD_LIMIT

function toRows(flat: number[], rows: Rows = new Map()): Rows {
  for (let i = 0; i + 2 < flat.length; i += 3) {
    const [y, a, b] = [flat[i], flat[i + 1], flat[i + 2]]
    if (!isCell(y) || !isCell(a) || !isCell(b)) continue
    const list = rows.get(y) ?? []
    list.push(a <= b ? [a, b] : [b, a])
    rows.set(y, list)
  }
  return rows
}

function toFlat(rows: Rows): number[] {
  const flat: number[] = []
  for (const y of [...rows.keys()].sort((p, q) => p - q)) {
    const spans = rows.get(y)!.sort((p, q) => p[0] - q[0])
    let [x0, x1] = spans[0]!
    for (const [a, b] of spans.slice(1)) {
      if (a <= x1 + 1) {
        x1 = Math.max(x1, b)
      } else {
        flat.push(y, x0, x1)
        ;[x0, x1] = [a, b]
      }
    }
    flat.push(y, x0, x1)
  }
  return flat
}

/** Lê as faixas guardadas (JSON), juntando as que se tocam e descartando lixo. */
export function readExplored(value: unknown): number[] {
  return Array.isArray(value) ? toFlat(toRows(value as number[])) : []
}

/** Junta faixas novas às guardadas. `null` = passaria do limite (o novo não é guardado). */
export function mergeExplored(current: number[], added: number[]): number[] | null {
  const merged = toFlat(toRows(added, toRows(current)))
  return merged.length / 3 > EXPLORED_LIMITS.spans ? null : merged
}
