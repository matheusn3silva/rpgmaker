<template>
  <Teleport to="body">
    <div
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px] sm:p-4"
      @click.self="$emit('close')"
    >
      <div
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        class="w-full bg-surface border border-line shadow-2xl rounded-t-2xl sm:rounded-xl
               max-h-[90vh] flex flex-col"
        :class="SIZES[size]"
      >
        <header class="flex items-start gap-4 px-5 pt-5 pb-3">
          <div class="flex-1 min-w-0">
            <h2 :id="titleId" class="text-lg font-semibold text-fg">{{ title }}</h2>
            <p v-if="description" class="text-sm text-fg-muted mt-0.5">{{ description }}</p>
          </div>
          <BaseButton variant="ghost" size="icon" aria-label="Fechar" @click="$emit('close')">
            <AppIcon name="x" :size="16" />
          </BaseButton>
        </header>

        <div v-if="$slots.default" class="px-5 pb-5 overflow-y-auto">
          <slot />
        </div>

        <footer v-if="$slots.footer" class="flex gap-3 px-5 py-4 border-t border-line">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, useId } from 'vue'
import AppIcon from './AppIcon.vue'
import BaseButton from './BaseButton.vue'

withDefaults(defineProps<{ title: string; description?: string; size?: 'sm' | 'md' | 'lg' }>(), {
  size: 'md',
})

const emit = defineEmits<{ close: [] }>()

const SIZES = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' } as const

const titleId = useId()

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>
