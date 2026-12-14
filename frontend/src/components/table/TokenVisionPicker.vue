<template>
  <!--
    Visão na névoa (o Mestre define; só aparece com a névoa ligada): uma barra de arrastar de
    "Só a peça" (0) até 60 casas, com o número ao lado para digitar (pedido do autor em
    2026-12-14, no lugar das escolhas prontas). Enquanto arrasta ou digita, o mapa mostra o
    círculo em volta da peça; ao soltar, a visão é salva.
  -->
  <div data-testid="token-vision">
    <div class="flex items-baseline gap-2">
      <label :for="sliderId" class="flex-1 text-sm font-semibold text-fg" data-tip="Com a névoa ligada, o dono da peça enxerga esse raio em volta dela">Visão</label>
      <span class="text-xs text-fg-muted tabular-nums" aria-live="polite" data-testid="token-vision-label">{{ visionLabel(shown, METERS_PER_CELL) }}</span>
    </div>
    <div class="mt-1.5 flex items-center gap-2.5">
      <input
        :id="sliderId"
        type="range"
        min="0"
        :max="TOKEN_VISION.max"
        step="1"
        :value="shown ?? 0"
        class="h-2 min-w-0 flex-1 cursor-pointer accent-(--c-accent-bg) disabled:cursor-default"
        :aria-valuetext="visionLabel(shown, METERS_PER_CELL)"
        :disabled="busy"
        data-testid="token-vision-slider"
        @input="slide"
        @change="save"
        @blur="endPreview"
      />
      <input
        type="number"
        inputmode="numeric"
        min="0"
        :max="TOKEN_VISION.max"
        step="1"
        :value="shown ?? 0"
        class="h-8 w-14 shrink-0 rounded-md border border-line bg-surface px-1.5 text-center text-sm text-fg tabular-nums"
        aria-label="Raio da visão, em casas (0 = só a peça)"
        :disabled="busy"
        data-testid="token-vision-custom"
        @input="slide"
        @change="save"
        @blur="endPreview"
      />
    </div>
    <div class="mt-1 flex justify-between pr-16 text-[11px] text-fg-muted" aria-hidden="true">
      <span>Só a peça</span>
      <span>{{ TOKEN_VISION.max }} casas</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { TOKEN_VISION, typedVision, visionLabel } from '@/domain/fog'
import { METERS_PER_CELL } from '@/domain/ruler'

const props = defineProps<{
  /** Raio atual em casas além da peça (`null` = só a peça). */
  vision: number | null
  busy?: boolean
}>()

const emit = defineEmits<{
  change: [vision: number | null]
  /** Mostrar no mapa como ficaria esse raio (enquanto o Mestre arrasta ou digita). */
  preview: [vision: number | null]
  'preview-end': []
}>()

const sliderId = useId()
/** Raio enquanto o Mestre arrasta ou digita (`undefined` = mostra o que vale). */
const draft = ref<number | null | undefined>(undefined)
const shown = computed(() => (draft.value === undefined ? props.vision : draft.value))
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
    // Valor fora do limite (ou igual ao de agora): volta a mostrar o que vale
    draft.value = undefined
    input.value = String(props.vision ?? 0)
  }
  emit('preview-end')
}

function endPreview() {
  emit('preview-end')
}
</script>
