<template>
  <!--
    Fundo animado de brasas subindo (Configurações → Aparência → Fundo animado). Fica atrás do
    conteúdo, sem receber cliques; a cor e a força vêm do tema (`--c-embers` e `--embers-opacity`).
    Regras em domain/embers.ts. Para quando a aba fica escondida. Quem usa posiciona o <div> (o
    <canvas> não estica com top/bottom: ficaria com o tamanho próprio, 300 × 150).
  -->
  <div class="ember-background pointer-events-none" aria-hidden="true" data-testid="ember-background">
    <canvas ref="canvas" class="block size-full" />
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useThemeStore } from '@/stores/theme.store'
import {
  DEFAULT_EMBER_RGB,
  MAX_EMBER_DPR,
  emberAlpha,
  emberCount,
  emberDrawX,
  isEmberGone,
  parseRgbTriplet,
  spawnEmber,
  stepEmber,
  type Ember,
} from '@/domain/embers'

const canvas = ref<HTMLCanvasElement | null>(null)
const themeStore = useThemeStore()

let ctx: CanvasRenderingContext2D | null = null
let sprite: HTMLCanvasElement | null = null
const embers: Ember[] = []
let width = 0
let height = 0
let frame = 0
let last = 0
let resizeObserver: ResizeObserver | null = null

/** Brilho redondo desenhado uma vez (o `drawImage` dele é bem mais leve que um `shadowBlur` por brasa). */
function buildSprite() {
  const raw = getComputedStyle(canvas.value ?? document.documentElement).getPropertyValue('--c-embers')
  const [r, g, b] = parseRgbTriplet(raw) ?? DEFAULT_EMBER_RGB
  const size = 64
  const el = document.createElement('canvas')
  el.width = el.height = size
  const c = el.getContext('2d')
  if (!c) return
  const gradient = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`)
  gradient.addColorStop(0.18, `rgba(${r}, ${g}, ${b}, 0.85)`)
  gradient.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.25)`)
  gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
  c.fillStyle = gradient
  c.fillRect(0, 0, size, size)
  sprite = el
}

function resize() {
  const el = canvas.value
  if (!el || !ctx) return
  width = el.clientWidth
  height = el.clientHeight
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_EMBER_DPR)
  el.width = Math.round(width * dpr)
  el.height = Math.round(height * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  // Ajusta a quantidade à área nova: tira o excesso ou completa espalhando pela tela
  const target = emberCount(width, height)
  if (embers.length > target) embers.length = target
  while (embers.length < target) embers.push(spawnEmber(width, height, Math.random, true))
}

function draw(now: number) {
  frame = requestAnimationFrame(draw)
  const seconds = last ? (now - last) / 1000 : 0
  last = now
  if (!ctx || !sprite) return
  ctx.clearRect(0, 0, width, height)
  for (let i = 0; i < embers.length; i++) {
    const ember = embers[i]!
    stepEmber(ember, seconds)
    if (isEmberGone(ember, width)) {
      embers[i] = spawnEmber(width, height)
      continue
    }
    const size = ember.radius * 6
    ctx.globalAlpha = emberAlpha(ember)
    ctx.drawImage(sprite, emberDrawX(ember) - size / 2, ember.y - size / 2, size, size)
  }
  ctx.globalAlpha = 1
}

function start() {
  if (frame || document.visibilityState === 'hidden') return
  last = 0
  frame = requestAnimationFrame(draw)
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
  if (!el || !ctx) return
  buildSprite()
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

// Trocou o tema: a cor das brasas vem dele (depois que a classe do <html> mudou)
watch(
  () => themeStore.theme,
  async () => {
    await nextTick()
    buildSprite()
  },
)
</script>

<style scoped>
.ember-background {
  opacity: var(--embers-opacity, 0.6);
}
</style>
