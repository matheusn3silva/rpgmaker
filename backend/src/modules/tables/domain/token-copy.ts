/**
 * Cópias de peças (duplicar criaturas, clonagem de personagens).
 *
 * A cópia nasce ao lado da original com tudo o que ela tem agora: tamanho, Vida, Centelha,
 * Brasa, escudo, efeitos e Pulsos gastos. Ela não nasce morta. A cópia de um personagem
 * usa a mesma ficha (testes, habilidades), mas tem Vida/Centelha próprias na mesa e é
 * marcada como `clone`. Quem controla a original controla a cópia (o dono continua o mesmo).
 */

/** Maior nome de peça (igual ao do banco). */
const NAME_MAX = 50

/**
 * Nome da cópia sem repetir as peças da mesa: "Lobo" → "Lobo 2" → "Lobo 3"…
 * (copiar "Lobo 2" também gera o próximo número). Espelho de `nextCreatureName` no frontend.
 */
export function nextCopyName(name: string, names: string[]): string {
  const trimmed = name.trim()
  const base = trimmed.replace(/\s+\d+$/, '') || trimmed
  const lower = base.toLowerCase()
  const used = names
    .map((n) => n.trim().toLowerCase())
    .map((n) => (n === lower ? 1 : n.startsWith(`${lower} `) && /^\d+$/.test(n.slice(lower.length + 1)) ? Number(n.slice(lower.length + 1)) : 0))
    .filter((n) => n > 0)
  const next = used.length ? Math.max(...used) + 1 : 2
  return `${base} ${next}`.slice(0, NAME_MAX)
}
