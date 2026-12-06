<template>
  <div>
    <p class="mb-0.5 text-xs uppercase tracking-wider text-fg-faint">{{ label }}</p>
    <p class="text-sm text-fg">{{ value === null || value === undefined || value === '' ? '—' : value }}</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string; value?: string | number | null }>()
</script>
