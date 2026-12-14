/**
 * Fundo animado (Configurações → Tema → Fundo animado): runas, dados e mapas que aparecem e
 * somem devagar atrás das telas (pedido do autor em 2026-12-14, no lugar das brasas: "altere
 * para runas, dados e mapas RPG aparecendo e sumindo"). Fica em todas as telas menos a Mesa
 * (`RpgBackdrop`, no `AppLayout` e no `AuthLayout`). Aqui ficam as regras puras: a
 * preferência, os desenhos, quantos cabem na tela e o ciclo de cada um. A cor vem do tema
 * (`--c-backdrop` em `main.css`).
 */

export const BACKDROP_STORAGE_KEY = 'rpgmaker.backdrop'
/** Chave da versão com brasas (2.2.0): quem já tinha escolhido continua com a escolha. */
export const LEGACY_BACKDROP_STORAGE_KEY = 'rpgmaker.embers'

/** A escolha salva no aparelho (a chave nova; sem ela, a das brasas). */
export function savedBackdropChoice(read: (key: string) => string | null): string | null {
  return read(BACKDROP_STORAGE_KEY) ?? read(LEGACY_BACKDROP_STORAGE_KEY)
}

/**
 * Fundo animado ligado? O que a pessoa escolheu; sem escolha, ligado, menos em quem pede
 * "reduzir movimento" no aparelho (como os Dados 3D).
 */
export function backdropEnabled(saved: string | null, reducedMotion: boolean): boolean {
  if (saved === 'on') return true
  if (saved === 'off') return false
  return !reducedMotion
}

/** Densidade máxima de pixels do canvas (telas de alta densidade pesariam sem ganho visível). */
export const MAX_BACKDROP_DPR = 1.5
/** Maior passo de tempo de um quadro: depois de uma pausa, nada dá um salto. */
export const MAX_FRAME_SECONDS = 0.05
/** Os desenhos andam devagar: 30 quadros por segundo bastam e poupam bateria. */
export const BACKDROP_FRAME_MS = 33

// ── Desenhos ──────────────────────────────────────────────────────────────

export type GlyphKind = 'rune' | 'die' | 'map'

/**
 * Um desenho de traço, numa caixa de 24 × 24 (como os ícones): `paths` em traço contínuo,
 * `dashed` em traço pontilhado (a trilha do mapa) e `dots` como pontos cheios (os do dado).
 */
export interface Glyph {
  id: string
  kind: GlyphKind
  paths: readonly string[]
  dashed?: readonly string[]
  dots?: readonly (readonly [number, number])[]
}

export const GLYPHS: readonly Glyph[] = [
  // Runas (alfabeto rúnico antigo)
  { id: 'fehu', kind: 'rune', paths: ['M9 3V21M9 9L16 4M9 14L16 9'] },
  { id: 'uruz', kind: 'rune', paths: ['M7 21V3L17 9V21'] },
  { id: 'thurisaz', kind: 'rune', paths: ['M8 3V21M8 7.5L15 12L8 16.5'] },
  { id: 'ansuz', kind: 'rune', paths: ['M9 3V21M9 4L16 9M9 9L16 14'] },
  { id: 'raidho', kind: 'rune', paths: ['M8 21V3L15 7L8 11L15 21'] },
  { id: 'kenaz', kind: 'rune', paths: ['M15 5L8 12L15 19'] },
  { id: 'hagalaz', kind: 'rune', paths: ['M8 3V21M16 3V21M8 10L16 14'] },
  { id: 'algiz', kind: 'rune', paths: ['M12 3V21M12 11L6 5M12 11L18 5'] },
  { id: 'sowilo', kind: 'rune', paths: ['M15 3L8 10L16 14L9 21'] },
  { id: 'tiwaz', kind: 'rune', paths: ['M12 21V3M6 9L12 3L18 9'] },
  { id: 'ingwaz', kind: 'rune', paths: ['M12 4L18 12L12 20L6 12Z'] },
  { id: 'dagaz', kind: 'rune', paths: ['M6 4V20L18 4V20Z'] },
  { id: 'othala', kind: 'rune', paths: ['M12 3L17.5 9L8 19.5M12 3L6.5 9L16 19.5'] },
  // Dados
  {
    id: 'd20',
    kind: 'die',
    paths: [
      'M12 1.5L21 6.75V17.25L12 22.5L3 17.25V6.75Z',
      'M12 7.2L17 15.8H7Z',
      'M12 7.2V1.5M12 7.2L3 6.75M12 7.2L21 6.75M17 15.8L21 6.75M17 15.8L21 17.25M17 15.8L12 22.5M7 15.8L3 6.75M7 15.8L3 17.25M7 15.8L12 22.5',
    ],
  },
  { id: 'd8', kind: 'die', paths: ['M12 2L20 12L12 22L4 12Z', 'M4 12H20M12 2L14.5 12L12 22'] },
  {
    id: 'd6',
    kind: 'die',
    paths: ['M12 2L20.5 6.9V16.9L12 21.8L3.5 16.9V6.9Z', 'M3.5 6.9L12 11.8L20.5 6.9M12 11.8V21.8'],
    dots: [
      [12, 6.9],
      [6.2, 12.6],
      [9.3, 16.3],
      [14.7, 12.6],
      [16.25, 14.45],
      [17.8, 16.3],
    ],
  },
  // Mapas
  {
    id: 'map',
    kind: 'map',
    paths: ['M3 6L9 3.5L15 6L21 3.5V18L15 20.5L9 18L3 20.5Z', 'M9 3.5V18M15 6V20.5', 'M16.6 7.4L19.2 10M19.2 7.4L16.6 10'],
    dashed: ['M5 16.5C7 12.5 9.5 15.5 11.5 11.5S15 9.5 16.4 9.4'],
  },
  {
    id: 'compass',
    kind: 'map',
    paths: ['M12 2L13.8 10.2L22 12L13.8 13.8L12 22L10.2 13.8L2 12L10.2 10.2Z', 'M5.5 12A6.5 6.5 0 1 0 18.5 12A6.5 6.5 0 1 0 5.5 12'],
  },
]

/** Quanto de cada tipo aparece: metade runas, o resto dados e mapas. */
export const GLYPH_KIND_WEIGHTS: Record<GlyphKind, number> = { rune: 0.5, die: 0.3, map: 0.2 }

export type Random = () => number

/** Sorteia um desenho (o índice em `GLYPHS`): primeiro o tipo, pelo peso, depois um do tipo. */
export function pickGlyph(random: Random = Math.random): number {
  let roll = random()
  let kind: GlyphKind = 'map'
  for (const [k, weight] of Object.entries(GLYPH_KIND_WEIGHTS) as [GlyphKind, number][]) {
    if (roll < weight) {
      kind = k
      break
    }
    roll -= weight
  }
  const options = GLYPHS.map((g, i) => (g.kind === kind ? i : -1)).filter((i) => i >= 0)
  return options[Math.min(Math.floor(random() * options.length), options.length - 1)]!
}

// ── Ciclo de cada desenho ─────────────────────────────────────────────────

/** Área (px²) por desenho: um a cada 70 mil, entre 6 (celular) e 18 (tela grande). */
const AREA_PER_MARK = 70_000
const MIN_MARKS = 6
const MAX_MARKS = 18

/** Quantos desenhos para uma área de `width` × `height` px (nenhum sem área). */
export function markCount(width: number, height: number): number {
  if (width <= 0 || height <= 0) return 0
  return Math.max(MIN_MARKS, Math.min(MAX_MARKS, Math.round((width * height) / AREA_PER_MARK)))
}

/** Tamanho na tela (px) de cada tipo: as runas menores, os mapas maiores. */
export const MARK_SIZES: Record<GlyphKind, readonly [number, number]> = { rune: [24, 42], die: [30, 54], map: [34, 60] }

export interface Mark {
  /** Índice em `GLYPHS`. */
  glyph: number
  /** Centro (px). */
  x: number
  y: number
  /** Lado da caixa do desenho (px). */
  size: number
  /** Giro (radianos) e quanto gira por segundo (os dados rolam devagar; o resto fica quase parado). */
  rotation: number
  spin: number
  /** Deriva (px/s): sobe um pouco, como fumaça. */
  vx: number
  vy: number
  /** Idade e duração (s): aparece, fica e some. */
  age: number
  life: number
  /** Brilho no auge (0 a 1), antes da força do tema. */
  peak: number
}

/** Distância mínima entre dois desenhos, para não ficarem um em cima do outro. */
function farEnough(x: number, y: number, size: number, others: readonly Mark[]): boolean {
  return others.every((o) => Math.hypot(o.x - x, o.y - y) > (o.size + size) * 0.6 + 8)
}

/**
 * Um desenho novo num lugar livre da área (tenta algumas vezes; sem lugar livre, fica no último
 * sorteado). `scattered`: já numa idade qualquer (para a tela não começar com todos acendendo
 * juntos).
 */
export function spawnMark(
  width: number,
  height: number,
  random: Random = Math.random,
  others: readonly Mark[] = [],
  scattered = false,
): Mark {
  const glyph = pickGlyph(random)
  const kind = GLYPHS[glyph]!.kind
  const [minSize, maxSize] = MARK_SIZES[kind]
  const size = minSize + random() * (maxSize - minSize)
  const half = size / 2
  let x = half
  let y = half
  for (let attempt = 0; attempt < 8; attempt++) {
    x = half + random() * Math.max(width - size, 0)
    y = half + random() * Math.max(height - size, 0)
    if (farEnough(x, y, size, others)) break
  }
  const tilt = kind === 'rune' ? 0.15 : 0.4
  const life = 7 + random() * 5
  return {
    glyph,
    x,
    y,
    size,
    rotation: (random() * 2 - 1) * tilt,
    spin: kind === 'die' ? (random() * 2 - 1) * 0.12 : 0,
    vx: (random() * 2 - 1) * 1.5,
    vy: -(2 + random() * 4),
    age: scattered ? random() * life : 0,
    life,
    peak: 0.6 + random() * 0.4,
  }
}

/** Avança o desenho `seconds` segundos (muda o objeto: são vários por quadro). */
export function stepMark(mark: Mark, seconds: number): void {
  const dt = Math.min(Math.max(seconds, 0), MAX_FRAME_SECONDS)
  mark.age += dt
  mark.x += mark.vx * dt
  mark.y += mark.vy * dt
  mark.rotation += mark.spin * dt
}

/** Brilho de 0 a 1: aparece no primeiro 30% da vida, fica e some nos últimos 35%. */
export function markAlpha(mark: Mark): number {
  const t = mark.life > 0 ? mark.age / mark.life : 1
  if (t >= 1 || t <= 0) return 0
  const fade = t < 0.3 ? t / 0.3 : t > 0.65 ? (1 - t) / 0.35 : 1
  // Suave nas pontas (sem começar ou parar de repente)
  const eased = fade * fade * (3 - 2 * fade)
  return Math.max(0, Math.min(1, eased * mark.peak))
}

/** O desenho sumiu e dá lugar a outro. */
export function isMarkGone(mark: Mark): boolean {
  return mark.age >= mark.life
}

// ── Cor ───────────────────────────────────────────────────────────────────

/** Lê a cor `--c-backdrop` ("245 185 66"). Valor inválido: `null` (vale o dourado padrão). */
export function parseRgbTriplet(value: string): [number, number, number] | null {
  const parts = value.trim().split(/[\s,]+/)
  if (parts.length !== 3) return null
  const nums = parts.map(Number)
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null
  return [nums[0]!, nums[1]!, nums[2]!]
}

/** Dourado, quando o tema não diz a cor. */
export const DEFAULT_BACKDROP_RGB: [number, number, number] = [245, 185, 66]
