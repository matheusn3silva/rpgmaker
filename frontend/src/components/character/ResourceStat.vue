<template>
  <div class="min-w-0 rounded-md border border-line bg-raised/70 px-2 py-2 sm:px-3" :title="hint">
    <p class="flex items-center gap-1 font-display text-[0.64rem] font-semibold uppercase tracking-normal text-fg-faint sm:text-[0.68rem] sm:tracking-wider">
      <AppIcon v-if="icon" :name="icon" :size="12" class="shrink-0" :class="colorClass" />
      {{ label }}
    </p>
    <p class="font-display text-xl font-bold leading-tight" :class="colorClass ?? 'text-fg'">{{ value }}</p>
    <p v-if="hint" class="text-[0.72rem] leading-tight text-fg-faint">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'

defineProps<{ label: string; value: number | string; icon?: IconName; colorClass?: string; hint?: string }>()
</script>
