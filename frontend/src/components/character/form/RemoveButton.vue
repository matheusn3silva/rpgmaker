<template>
  <!-- Lixeira pequena para tirar uma linha de uma lista do formulário -->
  <button
    type="button"
    class="rounded-md p-2 text-fg-muted hover:bg-danger-soft hover:text-danger focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
    :aria-label="label"
    :title="label"
  >
    <AppIcon name="trash" :size="17" />
  </button>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'

defineProps<{ label: string }>()
</script>
