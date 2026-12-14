<template>
  <!--
    Um dado desenhado (triângulo no d4, quadrado no d6… no d20, o icosaedro: hexágono com o
    triângulo da face da frente e as arestas) com o número no meio. `plain`: só o traço,
    na cor do texto (o cartão da rolagem no chat, como na imagem de referência).
  -->
  <svg :width="size" :height="size" viewBox="0 0 64 64" aria-hidden="true" class="overflow-visible">
    <polygon v-if="points" :points="points" :class="shapeClass" stroke-width="3" stroke-linejoin="round" />
    <rect v-else-if="shape === 'd6'" x="6" y="6" width="52" height="52" rx="10" :class="shapeClass" stroke-width="3" />
    <circle v-else cx="32" cy="32" r="28" :class="shapeClass" stroke-width="3" />
    <!-- Facetas do d20: a face da frente e as arestas até o contorno (só o desenho) -->
    <g v-if="shape === 'd20'" fill="none" class="stroke-current" :class="plain ? 'opacity-70' : 'opacity-35'" stroke-width="2" stroke-linejoin="round" data-testid="d20-facets">
      <polygon points="32,15 50,45 14,45" />
      <path d="M32 2 L32 15 M58 17 L32 15 M58 17 L50 45 M58 47 L50 45 M32 62 L50 45 M32 62 L14 45 M6 47 L14 45 M6 17 L14 45 M6 17 L32 15" />
    </g>
    <text
      x="32"
      :y="shape === 'd4' ? 46 : shape === 'd20' ? 35 : 33"
      text-anchor="middle"
      dominant-baseline="middle"
      class="font-display font-bold"
      :class="textClass"
      :font-size="shape === 'd20' ? (value >= 100 ? 13 : value >= 10 ? 16 : 19) : value >= 100 ? 17 : value >= 10 ? 22 : 26"
    >
      {{ value }}
    </text>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { dieShape } from '@/domain/dice-tray'

const props = withDefaults(
  defineProps<{
    sides: number
    value: number
    tone?: 'critical' | 'fumble' | 'dropped' | null
    size?: number
    /** Só o traço, na cor do texto (sem o fundo azul). */
    plain?: boolean
  }>(),
  { tone: null, size: 56, plain: false },
)

const shape = computed(() => dieShape(props.sides))
const POINTS: Partial<Record<ReturnType<typeof dieShape>, string>> = {
  d4: '32,4 61,58 3,58',
  d8: '32,2 62,32 32,62 2,32',
  d10: '32,2 60,26 32,62 4,26',
  d12: '32,3 61,24 50,59 14,59 3,24',
  d20: '32,2 58,17 58,47 32,62 6,47 6,17',
}
const points = computed(() => POINTS[shape.value] ?? null)

const shapeClass = computed(() => {
  if (props.tone === 'critical') return 'fill-success-soft stroke-success text-success'
  if (props.tone === 'fumble') return 'fill-danger-soft stroke-danger text-danger'
  if (props.tone === 'dropped') return 'fill-raised stroke-line-strong text-fg-muted'
  if (props.plain) return 'fill-transparent stroke-fg text-fg'
  return 'fill-accent-soft stroke-accent text-accent'
})
const textClass = computed(() => {
  if (props.tone === 'critical') return 'fill-success'
  if (props.tone === 'fumble') return 'fill-danger'
  if (props.tone === 'dropped') return 'fill-fg-muted'
  return 'fill-fg'
})
</script>
