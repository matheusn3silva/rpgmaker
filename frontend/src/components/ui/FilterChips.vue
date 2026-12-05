<template>
  <!-- Filtro em pílulas (um escolhido por vez), com contagem opcional -->
  <div class="flex flex-wrap gap-1" role="radiogroup" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="model === option.value"
      class="rounded-full border font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      :class="[
        size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-9 px-3 text-sm',
        model === option.value ? 'border-accent-bg bg-accent-bg text-on-accent' : 'border-line text-fg-muted hover:border-line-strong hover:text-fg',
      ]"
      @click="model = option.value"
    >
      {{ option.label }}<span v-if="counts" class="tabular-nums"> ({{ counts[option.value] ?? 0 }})</span>
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
defineProps<{
  options: { value: T; label: string }[]
  /** Nome do grupo para leitores de tela. */
  label: string
  counts?: Partial<Record<T, number>>
  size?: 'sm' | 'md'
}>()
const model = defineModel<T>({ required: true })
</script>
