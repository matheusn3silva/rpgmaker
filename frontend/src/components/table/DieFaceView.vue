<template>
  <!--
    Um dado desenhado com o número no meio. Cada dado tem o contorno e as arestas das faces,
    para parecer um dado de verdade (pedido do autor em 2026-12-14: "os outros dados no chat
    ficaram feios, não têm desenho de dado"): d4 triângulo, d6 cubo, d8 losango, d10 pipa,
    d12 pentágono com a face da frente e d20 icosaedro. Os maiores que o d20 (d22, d100…)
    usam o desenho do d20; os menores fora do comum (d3, d7…) ficam redondos. `plain`: só o traço, na cor do texto (o cartão da rolagem no chat).
    `label`: o texto no lugar do número ('' = só o desenho, para rolagens com vários dados).
  -->
  <svg :width="size" :height="size" viewBox="0 0 64 64" aria-hidden="true" class="overflow-visible">
    <polygon v-if="points" :points="points" :class="shapeClass" stroke-width="3" stroke-linejoin="round" />
    <circle v-else cx="32" cy="32" r="28" :class="shapeClass" stroke-width="3" />
    <!-- Arestas das faces (só o desenho) -->
    <g
      v-if="facets"
      fill="none"
      class="stroke-current"
      :class="plain ? 'opacity-70' : 'opacity-35'"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      :data-testid="`${shape}-facets`"
    >
      <polygon v-if="facets.face" :points="facets.face" />
      <path v-if="facets.edges" :d="facets.edges" />
    </g>
    <text
      v-if="text"
      :x="layout.x"
      :y="layout.y"
      text-anchor="middle"
      dominant-baseline="middle"
      class="font-display font-bold"
      :class="textClass"
      :font-size="fontSize"
    >
      {{ text }}
    </text>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { dieShape, type DieShape } from '@/domain/dice-tray'

const props = withDefaults(
  defineProps<{
    sides: number
    value: number
    tone?: 'critical' | 'fumble' | 'dropped' | null
    size?: number
    /** Só o traço, na cor do texto (sem o fundo azul). */
    plain?: boolean
    /** Texto no lugar do número (`''` = só o desenho do dado). */
    label?: string
  }>(),
  { tone: null, size: 56, plain: false, label: undefined },
)

const shape = computed(() => dieShape(props.sides))

/** Contorno de cada dado (em 64 × 64). */
const POINTS: Partial<Record<DieShape, string>> = {
  d4: '32,4 60,56 4,56',
  d6: '6,20 18,8 56,8 56,46 44,58 6,58',
  d8: '32,2 62,32 32,62 2,32',
  d10: '32,2 61,27 55,44 32,62 9,44 3,27',
  d12: '32,3 61,24 50,59 14,59 3,24',
  d20: '32,2 58,17 58,47 32,62 6,47 6,17',
}

/**
 * Faces: a da frente (onde fica o número, quando ela é desenhada) e as arestas até o
 * contorno. No d4 e no d8, as arestas param antes do número, no meio.
 */
const FACETS: Partial<Record<DieShape, { face?: string; edges?: string }>> = {
  d4: { edges: 'M32 4 L32 23 M4 56 L18 48 M60 56 L46 48' },
  d6: { edges: 'M6 20 L44 20 L56 8 M44 20 L44 58' },
  d8: { edges: 'M32 2 L32 19 M62 32 L45 32 M32 62 L32 45 M2 32 L19 32' },
  d10: { face: '32,2 46,33 32,44 18,33', edges: 'M46 33 L61 27 M18 33 L3 27 M32 44 L32 62' },
  d12: {
    face: '32,16.9 47.95,28.4 41.9,47.7 22.1,47.7 16.05,28.4',
    edges: 'M32 16.9 L32 3 M47.95 28.4 L61 24 M41.9 47.7 L50 59 M22.1 47.7 L14 59 M16.05 28.4 L3 24',
  },
  d20: {
    face: '32,15 50,45 14,45',
    edges: 'M32 2 L32 15 M58 17 L32 15 M58 17 L50 45 M58 47 L50 45 M32 62 L50 45 M32 62 L14 45 M6 47 L14 45 M6 17 L14 45 M6 17 L32 15',
  },
}

/** Onde fica o número e o tamanho dele com um algarismo (dois e três algarismos encolhem). */
const LAYOUT: Record<DieShape, { x: number; y: number; font: number }> = {
  d4: { x: 32, y: 41, font: 17 },
  d6: { x: 25, y: 40, font: 22 },
  d8: { x: 32, y: 33, font: 19 },
  d10: { x: 32, y: 30, font: 16 },
  d12: { x: 32, y: 35, font: 18 },
  d20: { x: 32, y: 35, font: 19 },
  round: { x: 32, y: 33, font: 26 },
}

const points = computed(() => POINTS[shape.value] ?? null)
const facets = computed(() => FACETS[shape.value] ?? null)
const layout = computed(() => LAYOUT[shape.value])
const text = computed(() => props.label ?? String(props.value))
const fontSize = computed(() => {
  const digits = text.value.length
  const scale = digits >= 3 ? 0.66 : digits === 2 ? 0.84 : 1
  return Math.round(layout.value.font * scale)
})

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
