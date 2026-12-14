/**
 * Fundo animado de brasas subindo (pedido do autor em 2026-12-14: "um fundo animado que lembre
 * RPG"). Fica atrás do conteúdo em todas as telas menos a Mesa (`EmberBackground`, no
 * `AppLayout` e no `AuthLayout`). Aqui ficam só as regras puras: a preferência, quantas brasas
 * cabem na tela e o movimento de cada uma. A cor vem do tema (`--c-embers` em `main.css`).
 */

export const EMBERS_STORAGE_KEY = 'rpgmaker.embers'

/**
 * Fundo animado ligado? O que a pessoa escolheu em Configurações → Aparência; sem escolha,
 * ligado, menos em quem pede "reduzir movimento" no aparelho (como os Dados 3D).
 */
export function embersEnabled(saved: string | null, reducedMotion: boolean): boolean {
  if (saved === 'on') return true
  if (saved === 'off') return false
  return !reducedMotion
}

/** Densidade máxima de pixels do canvas (telas de alta densidade pesariam sem ganho visível). */
export const MAX_EMBER_DPR = 1.5

/** Maior passo de tempo de um quadro: depois de uma pausa, a brasa não dá um salto. */
export const MAX_FRAME_SECONDS = 0.05

/** Área (px²) por brasa: uma a cada 28 mil, entre 10 (celular) e 48 (tela grande). */
const AREA_PER_EMBER = 28_000
const MIN_EMBERS = 10
const MAX_EMBERS = 48

/** Quantas brasas para uma área de `width` × `height` px (nenhuma sem área). */
export function emberCount(width: number, height: number): number {
  if (width <= 0 || height <= 0) return 0
  return Math.max(MIN_EMBERS, Math.min(MAX_EMBERS, Math.round((width * height) / AREA_PER_EMBER)))
}

export interface Ember {
  /** Posição do centro (px), sem o balanço. */
  x: number
  y: number
  /** Raio do miolo (px); o brilho vai até 6 vezes isso. */
  radius: number
  /** Subida (px/s). */
  speed: number
  /** Vento para o lado (px/s). */
  drift: number
  /** Balanço para os lados: amplitude (px) e frequência (voltas por segundo). */
  swayAmp: number
  swayFreq: number
  phase: number
  /** Idade e duração (s): a brasa acende, sobe e apaga. */
  age: number
  life: number
}

export type Random = () => number

/**
 * Uma brasa nova. Nasce da parte de baixo da área (de um terço da altura até um pouco abaixo
 * do fim): mais densas embaixo, como numa fogueira, mas cobrindo a tela toda ao subir.
 * `scattered`: já no meio da vida (para a tela começar cheia, sem esperar as brasas subirem).
 */
export function spawnEmber(width: number, height: number, random: Random = Math.random, scattered = false): Ember {
  const life = 8 + random() * 8
  const ember: Ember = {
    x: random() * width,
    y: height * (0.35 + random() * 0.75),
    radius: 1 + random() * 2.2,
    speed: 18 + random() * 32,
    drift: (random() - 0.5) * 12,
    swayAmp: 6 + random() * 18,
    swayFreq: 0.15 + random() * 0.35,
    phase: random() * Math.PI * 2,
    age: 0,
    life,
  }
  if (scattered) {
    ember.age = random() * life
    ember.y -= ember.speed * ember.age
  }
  return ember
}

/** Avança a brasa `seconds` segundos (muda o objeto: são dezenas por quadro). */
export function stepEmber(ember: Ember, seconds: number): void {
  const dt = Math.min(Math.max(seconds, 0), MAX_FRAME_SECONDS)
  ember.age += dt
  ember.y -= ember.speed * dt
  ember.x += ember.drift * dt
}

/** Onde desenhar: a posição com o balanço para os lados. */
export function emberDrawX(ember: Ember): number {
  return ember.x + Math.sin(ember.phase + ember.age * ember.swayFreq * Math.PI * 2) * ember.swayAmp
}

/**
 * Brilho de 0 a 1: acende no primeiro 15% da vida, apaga nos últimos 35% e tremula um pouco
 * no meio, como brasa de fogueira.
 */
export function emberAlpha(ember: Ember): number {
  const t = ember.life > 0 ? ember.age / ember.life : 1
  if (t >= 1) return 0
  const fade = t < 0.15 ? t / 0.15 : t > 0.65 ? (1 - t) / 0.35 : 1
  const flicker = 0.8 + 0.2 * Math.sin(ember.age * 7 + ember.phase)
  return Math.max(0, Math.min(1, fade * flicker))
}

/** A brasa acabou (apagou ou saiu da área) e deve renascer embaixo. */
export function isEmberGone(ember: Ember, width: number): boolean {
  return ember.age >= ember.life || ember.y < -20 || ember.x < -60 || ember.x > width + 60
}

/** Lê a cor `--c-embers` ("251 146 60"). Valor inválido: `null` (o fundo usa o laranja padrão). */
export function parseRgbTriplet(value: string): [number, number, number] | null {
  const parts = value.trim().split(/[\s,]+/)
  if (parts.length !== 3) return null
  const nums = parts.map(Number)
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null
  return [nums[0]!, nums[1]!, nums[2]!]
}

/** Laranja de fogueira, quando o tema não diz a cor. */
export const DEFAULT_EMBER_RGB: [number, number, number] = [251, 146, 60]
