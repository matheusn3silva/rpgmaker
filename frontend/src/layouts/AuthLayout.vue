<template>
  <div class="relative min-h-screen flex items-center justify-center px-4 py-10 bg-page text-fg overflow-hidden">
    <!-- Brilho âmbar sutil atrás do cartão: a "centelha" no escuro -->
    <div
      class="pointer-events-none absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 size-[36rem] rounded-full
             bg-accent-bg/10 blur-3xl"
      aria-hidden="true"
    />

    <div class="absolute right-3 top-3">
      <ThemeToggle />
    </div>

    <div class="relative w-full max-w-md">
      <header class="text-center mb-8">
        <AppWordmark size="lg" />
        <p class="mt-2 text-sm text-fg-faint">Forje sua lenda</p>
      </header>

      <BaseCard class="shadow-xl sm:p-8">
        <h1 v-if="title" class="text-xl font-semibold text-fg">{{ title }}</h1>
        <p v-if="subtitle" class="mt-1 text-sm text-fg-muted">{{ subtitle }}</p>
        <div :class="(title || subtitle) && 'mt-6'">
          <slot />
        </div>
      </BaseCard>

      <div v-if="$slots.footer" class="mt-6 text-center text-sm text-fg-muted">
        <slot name="footer" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppWordmark from '@/components/ui/AppWordmark.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'

defineProps<{ title?: string; subtitle?: string }>()
</script>
