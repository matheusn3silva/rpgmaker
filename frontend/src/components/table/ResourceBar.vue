<template>
  <!-- Barra de Vida/Centelha/Brasa com − / + e o valor editável. Na Vida, o escudo é o trecho cinza depois dela. -->
  <div>
    <div class="mb-1 flex items-baseline justify-between text-sm">
      <span class="font-semibold text-fg">{{ label }}</span>
      <span class="text-fg-muted tabular-nums">
        {{ value }} / {{ max }}<template v-if="shield"> <span class="font-semibold text-fg">+ {{ shield }} de escudo</span></template>
      </span>
    </div>
    <div class="flex items-center gap-2">
      <button
        v-if="editable"
        type="button"
        :class="stepButton"
        :aria-label="`Diminuir ${label}`"
        :disabled="value <= 0"
        @click="set(value - 1)"
      >
        <AppIcon name="minus" :size="16" />
      </button>
      <div
        class="relative h-6 flex-1 overflow-hidden rounded-md border border-line bg-raised"
        role="meter"
        :aria-label="label"
        :aria-valuenow="value"
        aria-valuemin="0"
        :aria-valuemax="max"
      >
        <div class="flex h-full">
          <div class="h-full transition-[width] duration-200" :class="barClass" :style="{ width: `${widths.value}%` }" />
          <div v-if="shield" class="h-full bg-shield transition-[width] duration-200" :style="{ width: `${widths.shield}%` }" data-testid="shield-bar" />
        </div>
      </div>
      <button
        v-if="editable"
        type="button"
        :class="stepButton"
        :aria-label="`Aumentar ${label}`"
        :disabled="value >= max"
        @click="set(value + 1)"
      >
        <AppIcon name="plus" :size="16" />
      </button>
      <input
        v-if="editable"
        type="number"
        inputmode="numeric"
        :min="0"
        :max="max"
        :value="value"
        class="w-16 rounded-md border border-line bg-surface px-2 py-1 text-center text-base text-fg tabular-nums focus:border-accent focus:outline-none"
        :aria-label="`${label} atual`"
        @change="onTyped"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { clampResource, hpTone, resourcePercent } from '@/domain/board'
import { hpWithShield } from '@/domain/token-effects'

const props = defineProps<{
  label: string
  value: number
  max: number
  kind: 'hp' | 'spark' | 'embers' | 'custom'
  editable?: boolean
  /** Só na Vida: pontos de escudo (trecho cinza depois da Vida). */
  shield?: number
}>()
const emit = defineEmits<{ change: [value: number] }>()

const stepButton =
  'flex size-8 shrink-0 items-center justify-center rounded-md border border-line text-fg-muted hover:bg-raised hover:text-fg ' +
  'disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'

/** Larguras (%) do valor e do escudo. Com escudo, a barra vale o maior entre o máximo e Vida + escudo. */
const widths = computed(() => {
  if (!props.shield) return { value: resourcePercent(props.value, props.max), shield: 0 }
  const bar = hpWithShield(props.value, props.shield, props.max)
  return { value: bar.hp, shield: bar.shield }
})

const barClass = computed(() => {
  if (props.kind === 'spark') return 'bg-spark'
  if (props.kind === 'embers') return 'bg-ember'
  /** Recurso da ficha do sistema (ex.: Sanidade). */
  if (props.kind === 'custom') return 'bg-accent-bg'
  return { ok: 'bg-success', hurt: 'bg-ember', critical: 'bg-danger' }[hpTone(props.value, props.max)]
})

function set(next: number) {
  const value = clampResource(next, props.max)
  if (value !== props.value) emit('change', value)
}

function onTyped(event: Event) {
  const input = event.target as HTMLInputElement
  set(Number(input.value))
  input.value = String(clampResource(Number(input.value), props.max))
}
</script>
