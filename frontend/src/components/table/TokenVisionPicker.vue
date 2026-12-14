<template>
  <!--
    Visão na névoa (o Mestre define; só aparece com a névoa ligada e uma peça escolhida): uma
    barra fina em cima da barra de ferramentas, de "Só a peça" (0) até 60 casas, com marcas a
    cada 12 (---°---°---°---°---, pedido do autor em 2026-12-14). Enquanto arrasta (ou usa as
    setas do teclado), o mapa mostra o círculo em volta da peça; ao soltar, a visão é salva.
  -->
  <div class="hud pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl px-3 py-1.5 shadow-lg" data-testid="token-vision">
    <label
      :for="sliderId"
      class="hud-text flex shrink-0 items-center gap-1.5 text-sm font-semibold"
      data-tip="Com a névoa ligada, o dono da peça enxerga esse raio em volta dela"
      data-tip-start
    >
      <AppIcon name="eye" :size="16" class="hud-accent" />
      Visão
    </label>
    <!-- A trilha e as marcas ficam por baixo; o círculo de arrastar é o do próprio controle -->
    <div class="relative h-6 min-w-0 flex-1">
      <div class="absolute inset-x-2 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line" aria-hidden="true">
        <div class="h-full rounded-full bg-accent-bg" :style="{ width: `${percent}%` }" />
        <span
          v-for="mark in VISION_MARKS"
          :key="mark"
          class="absolute top-1/2 size-2.5 -translate-1/2 rounded-full border-2 border-hud"
          :class="(shown ?? 0) >= mark ? 'bg-accent-bg' : 'bg-line-strong'"
          :style="{ left: `${(mark / TOKEN_VISION.max) * 100}%` }"
          data-testid="token-vision-mark"
        />
      </div>
      <input
        :id="sliderId"
        type="range"
        min="0"
        :max="TOKEN_VISION.max"
        step="1"
        :value="shown ?? 0"
        class="vision-range absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent disabled:cursor-default"
        :aria-label="name ? `Visão de ${name}` : undefined"
        :aria-valuetext="visionLabel(shown, METERS_PER_CELL)"
        :disabled="busy"
        data-testid="token-vision-slider"
        @input="slide"
        @change="save"
        @blur="endPreview"
      />
    </div>
    <span class="hud-muted w-24 shrink-0 text-right text-xs tabular-nums" aria-live="polite" data-testid="token-vision-label">
      {{ visionLabel(shown, METERS_PER_CELL) }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { TOKEN_VISION, typedVision, visionLabel, VISION_MARKS } from '@/domain/fog'
import { METERS_PER_CELL } from '@/domain/ruler'

const props = defineProps<{
  /** Raio atual em casas além da peça (`null` = só a peça). */
  vision: number | null
  /** Nome da peça (para os leitores de tela). */
  name?: string
  busy?: boolean
}>()

const emit = defineEmits<{
  change: [vision: number | null]
  /** Mostrar no mapa como ficaria esse raio (enquanto o Mestre arrasta). */
  preview: [vision: number | null]
  'preview-end': []
}>()

const sliderId = useId()
/** Raio enquanto o Mestre arrasta (`undefined` = mostra o que vale). */
const draft = ref<number | null | undefined>(undefined)
const shown = computed(() => (draft.value === undefined ? props.vision : draft.value))
/** Quanto da trilha fica pintado. */
const percent = computed(() => ((shown.value ?? 0) / TOKEN_VISION.max) * 100)
// A visão salva chegou (ou mudou por outra pessoa): a barra volta a mostrar o que vale
watch(
  () => props.vision,
  () => (draft.value = undefined),
)

function slide(event: Event) {
  const vision = typedVision((event.target as HTMLInputElement).value)
  if (vision === undefined) return
  draft.value = vision
  emit('preview', vision)
}

function save(event: Event) {
  const input = event.target as HTMLInputElement
  const vision = typedVision(input.value)
  if (vision !== undefined && vision !== props.vision) emit('change', vision)
  else {
    // Igual ao de agora: volta a mostrar o que vale
    draft.value = undefined
    input.value = String(props.vision ?? 0)
  }
  emit('preview-end')
}

function endPreview() {
  emit('preview-end')
}
</script>

<style scoped>
/* Só o círculo de arrastar aparece; a trilha e as marcas são desenhadas por baixo */
.vision-range::-webkit-slider-runnable-track {
  background: transparent;
}
.vision-range::-webkit-slider-thumb {
  appearance: none;
  width: 1rem;
  height: 1rem;
  border-radius: 9999px;
  border: 2px solid var(--c-hud);
  background: var(--c-accent-bg);
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.3);
}
.vision-range::-moz-range-track {
  background: transparent;
}
.vision-range::-moz-range-thumb {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 9999px;
  border: 2px solid var(--c-hud);
  background: var(--c-accent-bg);
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.3);
}
.vision-range:focus-visible {
  outline: none;
}
.vision-range:focus-visible::-webkit-slider-thumb {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--c-accent) 45%, transparent);
}
.vision-range:focus-visible::-moz-range-thumb {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--c-accent) 45%, transparent);
}
</style>
