<template>
  <div role="status" class="flex gap-2.5 rounded-md border px-3.5 py-3 text-sm" :class="TONES[tone].box">
    <AppIcon :name="TONES[tone].icon" :size="16" class="mt-0.5 shrink-0" />
    <div class="min-w-0"><slot /></div>
  </div>
</template>

<script setup lang="ts">
import AppIcon, { type IconName } from './AppIcon.vue'

export type AlertTone = 'info' | 'success' | 'warning' | 'danger'

withDefaults(defineProps<{ tone?: AlertTone }>(), { tone: 'info' })

const TONES: Record<AlertTone, { box: string; icon: IconName }> = {
  info: { box: 'bg-info-soft border-info/30 text-info', icon: 'info' },
  success: { box: 'bg-success-soft border-success/30 text-success', icon: 'check' },
  warning: { box: 'bg-accent-soft border-accent/30 text-accent', icon: 'alert' },
  danger: { box: 'bg-danger-soft border-danger/30 text-danger', icon: 'alert' },
}
</script>
