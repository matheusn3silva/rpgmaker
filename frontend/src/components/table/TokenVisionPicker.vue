<template>
  <!--
    Visão na névoa (o Mestre define): escolhas prontas em casas e um campo para outro valor.
    Passar o mouse (ou focar) numa escolha mostra o círculo no mapa antes de escolher.
  -->
  <div data-testid="token-vision">
    <div class="flex items-baseline gap-2">
      <span class="flex-1 text-sm font-semibold text-fg" data-tip="Com a névoa ligada, o dono da peça enxerga esse raio em volta dela">Visão</span>
      <span class="text-xs text-fg-muted tabular-nums" aria-live="polite" data-testid="token-vision-label">{{ visionLabel(vision, METERS_PER_CELL) }}</span>
    </div>
    <!-- Uma linha só: "Só a peça" no tamanho do texto e os raios dividindo o resto -->
    <div
      class="mt-1.5 grid gap-1"
      :style="{ gridTemplateColumns: `auto repeat(${VISION_CHOICES.length - 1}, minmax(0, 1fr))` }"
      role="group"
      aria-label="Raio da visão, em casas"
      @mouseleave="emit('preview-end')"
    >
      <button
        v-for="choice in VISION_CHOICES"
        :key="choice ?? 'none'"
        type="button"
        class="h-8 rounded-md border px-1.5 text-xs font-semibold tabular-nums transition-colors"
        :class="vision === choice ? 'border-accent/60 bg-accent-soft text-accent' : 'border-line text-fg-muted hover:bg-raised hover:text-fg'"
        :aria-pressed="vision === choice"
        :aria-label="visionLabel(choice, METERS_PER_CELL)"
        :title="visionLabel(choice, METERS_PER_CELL)"
        :disabled="busy"
        :data-testid="`token-vision-${choice ?? 'none'}`"
        @mouseenter="emit('preview', choice)"
        @focus="emit('preview', choice)"
        @blur="emit('preview-end')"
        @click="emit('change', choice)"
      >
        {{ choice === null ? 'Só a peça' : choice }}
      </button>
    </div>
    <label class="mt-1.5 flex items-center gap-1.5 text-xs text-fg-muted">
      Outro valor
      <input
          type="number"
          inputmode="numeric"
          :min="TOKEN_VISION.min"
          :max="TOKEN_VISION.max"
          step="1"
          :value="custom"
          class="h-8 w-14 rounded-md border border-line bg-surface px-1.5 text-center text-xs text-fg tabular-nums"
          :class="custom !== '' && 'border-accent/60'"
          aria-label="Outro raio da visão, em casas"
          :disabled="busy"
          data-testid="token-vision-custom"
          @input="onInput"
          @blur="emit('preview-end')"
          @change="onChange"
        />
      casas (até {{ TOKEN_VISION.max }})
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { TOKEN_VISION, typedVision, VISION_CHOICES, visionLabel } from '@/domain/fog'
import { METERS_PER_CELL } from '@/domain/ruler'

const props = defineProps<{
  /** Raio atual em casas além da peça (`null` = só a peça). */
  vision: number | null
  busy?: boolean
}>()

const emit = defineEmits<{
  change: [vision: number | null]
  /** Mostrar no mapa como ficaria esse raio (enquanto o Mestre escolhe). */
  preview: [vision: number | null]
  'preview-end': []
}>()

/** O campo "Outro" mostra o raio só quando ele não é uma das escolhas prontas. */
const custom = computed(() => (props.vision !== null && !VISION_CHOICES.includes(props.vision) ? String(props.vision) : ''))

function onInput(event: Event) {
  const vision = typedVision((event.target as HTMLInputElement).value)
  if (vision !== undefined) emit('preview', vision)
}

function onChange(event: Event) {
  const input = event.target as HTMLInputElement
  const vision = typedVision(input.value)
  if (vision !== undefined && vision !== props.vision) emit('change', vision)
  // Valor fora do limite (ou igual ao de agora): o campo volta a mostrar o que vale
  else input.value = custom.value
}
</script>
