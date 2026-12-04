<template>
  <div class="rounded-md border border-line bg-raised px-3 py-2.5">
    <div class="mb-1.5 flex items-baseline justify-between gap-2">
      <span class="text-sm text-fg-muted">
        {{ label }} <span class="text-xs text-fg-faint">{{ abbr }}</span>
      </span>
      <span class="text-lg font-bold text-fg">{{ value }}</span>
    </div>
    <div class="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
      <div class="h-full rounded-full bg-accent-bg transition-all duration-500" :style="{ width: `${percent}%` }" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

/** Escala visual da barra (não é limite de jogo: valores maiores enchem a barra). */
const ATTRIBUTE_BAR_MAX = 20

const props = defineProps<{ label: string; abbr?: string; value: number }>()

const percent = computed(() => Math.min(Math.max((props.value / ATTRIBUTE_BAR_MAX) * 100, 0), 100))
</script>
