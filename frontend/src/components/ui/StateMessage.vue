<template>
  <div class="flex flex-col items-center justify-center gap-3 py-14 text-center" :role="tone === 'error' ? 'alert' : 'status'">
    <span
      v-if="tone === 'loading'"
      class="size-6 rounded-full border-2 border-accent border-r-transparent animate-spin"
      aria-hidden="true"
    />
    <AppIcon v-else-if="icon" :name="icon" :size="28" class="text-fg-faint" />
    <p :class="tone === 'error' ? 'text-danger' : 'text-fg-muted'" class="text-sm">
      <slot />
    </p>
    <div v-if="$slots.action"><slot name="action" /></div>
  </div>
</template>

<script setup lang="ts">
import AppIcon, { type IconName } from './AppIcon.vue'

withDefaults(defineProps<{ tone?: 'loading' | 'error' | 'empty'; icon?: IconName }>(), {
  tone: 'empty',
})
</script>
