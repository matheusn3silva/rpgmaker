<template>
  <!--
    Fundo animado: runas, dados e mapas que aparecem e somem devagar (Configurações → Tema →
    Fundo animado). Fica atrás do conteúdo, sem receber cliques; a cor e a força vêm do tema
    (`--c-backdrop` e `--backdrop-opacity`). Regras em domain/backdrop.ts. Para quando a aba
    fica escondida. Quem usa posiciona o <div> (o <canvas> não estica com top/bottom: ficaria
    com o tamanho próprio, 300 × 150).
  -->
  <div class="rpg-backdrop pointer-events-none" aria-hidden="true" data-testid="rpg-backdrop">
    <canvas ref="canvas" class="block size-full" />
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useThemeStore } from '@/stores/theme.store'
import {
  BACKDROP_FRAME_MS,
  DEFAULT_BACKDROP_RGB,
  GLYPHS,
  MAX_BACKDROP_DPR,
  isMarkGone,
  markAlpha,
  markCount,
  parseRgbTriplet,
  spawnMark,
  stepMark,
  type Mark,
} from '@/domain/backdrop'

const canvas = ref<HTMLCanvasElement | null>(null)
const themeStore = useThemeStore()

/** Os traços de cada desenho, montados uma vez. */
interface GlyphPaths {
  solid: Path2D[]
  dashed: Path2D[]
  dots: readonly (readonly [number, number])[]
}

let ctx: CanvasRenderingContext2D | null = null
let glyphs: GlyphPaths[] = []
let color = `rgb(${DEFAULT_BACKDROP_RGB.join(' ')})`
const marks: Mark[] = []
let width = 0
let height = 0
let frame = 0
let lastStep = 0
let lastDraw = 0
let resizeObserver: ResizeObserver | null = null

function readColor() {
  const raw = getComputedStyle(canvas.value ?? document.documentElement).getPropertyValue('--c-backdrop')
  color = `rgb(${(parseRgbTriplet(raw) ?? DEFAULT_BACKDROP_RGB).join(' ')})`
}

function resize() {
  const el = canvas.value
  if (!el || !ctx) return
  width = el.clientWidth
  height = el.clientHeight
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_BACKDROP_DPR)
  el.width = Math.round(width * dpr)
  el.height = Math.round(height * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  // Ajusta a quantidade à área nova: tira o excesso ou completa em lugares livres
  const target = markCount(width, height)
  if (marks.length > target) marks.length = target
  while (marks.length < target) marks.push(spawnMark(width, height, Math.random, marks, true))
  paint()
}

function paint() {
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const mark of marks) {
    const alpha = markAlpha(mark)
    const paths = glyphs[mark.glyph]
    if (alpha <= 0 || !paths) continue
    // A caixa de 24 × 24 do desenho vira `size` px, girada no centro; o traço fica com 1,5 px
    const scale = mark.size / 24
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(mark.x, mark.y)
    ctx.rotate(mark.rotation)
    ctx.scale(scale, scale)
    ctx.translate(-12, -12)
    ctx.lineWidth = 1.5 / scale
    for (const path of paths.solid) ctx.stroke(path)
    if (paths.dashed.length) {
      ctx.setLineDash([3 / scale, 3 / scale])
      for (const path of paths.dashed) ctx.stroke(path)
      ctx.setLineDash([])
    }
    for (const [x, y] of paths.dots) {
      ctx.beginPath()
      ctx.arc(x, y, 1.1, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}

function tick(now: number) {
  frame = requestAnimationFrame(tick)
  if (lastDraw && now - lastDraw < BACKDROP_FRAME_MS) return
  lastDraw = now
  const seconds = lastStep ? (now - lastStep) / 1000 : 0
  lastStep = now
  for (let i = 0; i < marks.length; i++) {
    const mark = marks[i]!
    stepMark(mark, seconds)
    if (isMarkGone(mark)) marks[i] = spawnMark(width, height, Math.random, marks.filter((_, j) => j !== i))
  }
  paint()
}

function start() {
  if (frame || document.visibilityState === 'hidden') return
  lastStep = 0
  lastDraw = 0
  frame = requestAnimationFrame(tick)
}

function stop() {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
}

function onVisibility() {
  if (document.visibilityState === 'hidden') stop()
  else start()
}

onMounted(() => {
  const el = canvas.value
  ctx = el?.getContext('2d') ?? null
  if (!el || !ctx || typeof Path2D !== 'function') return
  glyphs = GLYPHS.map((g) => ({ solid: g.paths.map((d) => new Path2D(d)), dashed: (g.dashed ?? []).map((d) => new Path2D(d)), dots: g.dots ?? [] }))
  readColor()
  resize()
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(el)
  }
  document.addEventListener('visibilitychange', onVisibility)
  start()
})

onBeforeUnmount(() => {
  stop()
  resizeObserver?.disconnect()
  document.removeEventListener('visibilitychange', onVisibility)
})

// Trocou o tema: a cor vem dele (depois que a classe do <html> mudou)
watch(
  () => themeStore.theme,
  async () => {
    await nextTick()
    readColor()
    paint()
  },
)
</script>

<style scoped>
.rpg-backdrop {
  opacity: var(--backdrop-opacity, 0.2);
}
</style>
