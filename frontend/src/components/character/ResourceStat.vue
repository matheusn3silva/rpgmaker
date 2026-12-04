<template>
  <div class="rounded-lg border border-line bg-raised px-3 py-2" :title="hint">
    <p class="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-fg-faint">
      <AppIcon v-if="icon" :name="icon" :size="12" :class="colorClass" />
      {{ label }}
    </p>
    <p class="text-xl font-bold leading-tight" :class="colorClass ?? 'text-fg'">{{ value }}</p>
    <p v-if="hint" class="text-[11px] leading-tight text-fg-faint">{{ hint }}</p>
  </div>
</template>

<script setup lang="ts">
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'

defineProps<{ label: string; value: number | string; icon?: IconName; colorClass?: string; hint?: string }>()
</script>
