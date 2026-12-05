<template>
  <!-- Um dado desenhado (triângulo no d4, quadrado no d6… hexágono no d20) com o número no meio -->
  <svg :width="size" :height="size" viewBox="0 0 64 64" aria-hidden="true" class="overflow-visible">
    <polygon v-if="points" :points="points" :class="shapeClass" stroke-width="3" stroke-linejoin="round" />
    <rect v-else-if="shape === 'd6'" x="6" y="6" width="52" height="52" rx="10" :class="shapeClass" stroke-width="3" />
    <circle v-else cx="32" cy="32" r="28" :class="shapeClass" stroke-width="3" />
    <!-- Facetas do d20 (só o desenho) -->
    <polygon v-if="shape === 'd20'" points="32,14 49,42 15,42" fill="none" class="stroke-current opacity-30" stroke-width="2" stroke-linejoin="round" />
    <text
      x="32"
      :y="shape === 'd4' ? 46 : 33"
      text-anchor="middle"
      dominant-baseline="middle"
      class="font-display font-bold"
      :class="textClass"
      :font-size="value >= 100 ? 17 : value >= 10 ? 22 : 26"
    >
      {{ value }}
    </text>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { dieShape } from '@/domain/dice-tray'

const props = withDefaults(defineProps<{ sides: number; value: number; tone?: 'critical' | 'fumble' | 'dropped' | null; size?: number }>(), {
  tone: null,
  size: 56,
})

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
  return 'fill-accent-soft stroke-accent text-accent'
})
const textClass = computed(() => {
  if (props.tone === 'critical') return 'fill-success'
  if (props.tone === 'fumble') return 'fill-danger'
  if (props.tone === 'dropped') return 'fill-fg-muted'
  return 'fill-fg'
})
</script>
