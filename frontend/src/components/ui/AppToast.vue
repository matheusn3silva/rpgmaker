<template>
  <div
    class="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-4 z-[60] flex flex-col items-end gap-2 pointer-events-none"
    aria-live="polite"
  >
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="flex items-start gap-2.5 w-full sm:w-auto sm:max-w-sm px-4 py-3 rounded-xl text-sm
               bg-surface border border-line shadow-lg pointer-events-auto text-fg"
      >
        <AppIcon :name="ICONS[toast.type]" :size="16" class="mt-0.5 shrink-0" :class="COLORS[toast.type]" />
        <span>{{ toast.message }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>

<script lang="ts" setup>
import { useToast } from '@/composables/useToast'
import AppIcon from './AppIcon.vue'

const { toasts } = useToast()

const ICONS = { success: 'check', error: 'alert', info: 'info' } as const
const COLORS = { success: 'text-success', error: 'text-danger', info: 'text-info' } as const
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.25s ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.toast-leave-to {
  opacity: 0;
  transform: translateX(100%);
}
</style>
