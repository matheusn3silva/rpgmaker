<template>
  <!--
    Barra de Vida/Centelha/Brasa com − / + e o valor editável. Na Vida, o escudo é o trecho
    cinza depois dela. Cores fixas por recurso: Vida vermelho suave (vermelho forte quando
    está por um fio), Centelha azul, Brasa âmbar; recurso do sistema, o azul do destaque.
  -->
  <div>
    <div class="mb-1.5 flex items-center gap-1.5 text-sm">
      <AppIcon v-if="icon" :name="icon.name" :size="15" class="shrink-0" :class="icon.color" />
      <span class="min-w-0 truncate font-semibold text-fg">{{ label }}</span>
      <span class="ml-auto shrink-0 tabular-nums" :class="critical ? 'font-semibold text-danger' : 'text-fg-muted'" data-testid="resource-value">
        {{ value }} / {{ max }}<template v-if="shield"> <span class="font-semibold text-fg">+ {{ shield }} de escudo</span></template>
      </span>
    </div>
    <div class="flex items-center gap-2">
      <button
        v-if="editable"
        type="button"
        class="vtt-step"
        :aria-label="`Diminuir ${label}`"
        :disabled="value <= 0"
        @click="set(value - 1)"
      >
        <AppIcon name="minus" :size="16" />
      </button>
      <div
        class="relative h-2.5 flex-1 overflow-hidden rounded-full bg-page"
        role="meter"
        :aria-label="label"
        :aria-valuenow="value"
        aria-valuemin="0"
        :aria-valuemax="max"
      >
        <div class="flex h-full">
          <div class="h-full transition-[width] duration-200" :class="barClass" :style="{ width: `${widths.value}%` }" data-testid="resource-fill" />
          <div v-if="shield" class="h-full bg-shield transition-[width] duration-200" :style="{ width: `${widths.shield}%` }" data-testid="shield-bar" />
        </div>
      </div>
      <button
        v-if="editable"
        type="button"
        class="vtt-step"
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
        class="w-14 rounded-md border border-line bg-surface px-1.5 py-1 text-center text-base text-fg tabular-nums focus:border-accent focus:outline-none sm:text-sm"
        :aria-label="`${label} atual`"
        @change="onTyped"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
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


/** Larguras (%) do valor e do escudo. Com escudo, a barra vale o maior entre o máximo e Vida + escudo. */
const widths = computed(() => {
  if (!props.shield) return { value: resourcePercent(props.value, props.max), shield: 0 }
  const bar = hpWithShield(props.value, props.shield, props.max)
  return { value: bar.hp, shield: bar.shield }
})

/** Vida por um fio (a mesma faixa do tabuleiro): a barra e o número ficam no vermelho forte. */
const critical = computed(() => props.kind === 'hp' && hpTone(props.value, props.max) === 'critical')

const ICONS: Record<typeof props.kind, { name: IconName; color: string } | null> = {
  hp: { name: 'heart', color: 'text-vitality' },
  spark: { name: 'sparkles', color: 'text-spark' },
  embers: { name: 'flame', color: 'text-ember' },
  custom: null,
}
const icon = computed(() => ICONS[props.kind])

const barClass = computed(() => {
  if (props.kind === 'spark') return 'bg-bar-spark'
  if (props.kind === 'embers') return 'bg-bar-ember'
  /** Recurso da ficha do sistema (ex.: Sanidade). */
  if (props.kind === 'custom') return 'bg-accent-bg'
  return critical.value ? 'bg-danger-bg' : 'bg-bar-vitality'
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
