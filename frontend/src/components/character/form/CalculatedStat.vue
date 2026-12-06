<template>
  <!-- Valor calculado pelos atributos (não editável) -->
  <div>
    <p class="mb-1.5 flex items-center justify-between gap-2 text-sm text-fg-muted">
      {{ label }}
      <span v-if="formula" class="truncate text-xs">{{ formula }}</span>
    </p>
    <div class="flex items-baseline gap-1.5 rounded-md border border-dashed border-line-strong px-3.5 py-2.5 text-sm">
      <template v-if="value !== null">
        <span class="font-bold" :class="tone ?? 'text-fg'">{{ value }}</span>
        <span class="text-xs text-fg-muted">automático</span>
      </template>
      <span v-else class="text-xs text-fg-muted">{{ empty }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string; formula?: string; value: number | string | null; tone?: string; empty?: string }>()
</script>
