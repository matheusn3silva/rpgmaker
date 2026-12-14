<template>
  <div class="board relative min-h-screen flex items-center justify-center px-4 py-10 text-fg overflow-hidden">
    <!-- Brasas subindo atrás de tudo (Configurações → Aparência → Fundo animado) -->
    <EmberBackground v-if="embersStore.enabled" class="absolute inset-0" />

    <!-- Luz de vela suave atrás do cartão -->
    <div
      class="pointer-events-none absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 size-[32rem] rounded-full
             bg-accent-bg/10 blur-3xl"
      aria-hidden="true"
    />

    <div class="absolute right-3 top-3">
      <ThemeToggle />
    </div>

    <div class="relative w-full max-w-md">
      <header class="mb-6 text-center">
        <AppWordmark size="lg" />
        <p class="mt-2 font-display text-xs uppercase tracking-[0.3em] text-fg-faint">Forje sua lenda</p>
        <OrnamentDivider class="mx-auto mt-4 max-w-56" />
      </header>

      <BaseCard class="sm:p-8">
        <h1 v-if="title" class="font-display text-xl font-bold text-fg">{{ title }}</h1>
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
import EmberBackground from '@/components/ui/EmberBackground.vue'
import { useEmbersStore } from '@/stores/embers.store'
import BaseCard from '@/components/ui/BaseCard.vue'
import OrnamentDivider from '@/components/ui/OrnamentDivider.vue'
import ThemeToggle from '@/components/ui/ThemeToggle.vue'

defineProps<{ title?: string; subtitle?: string }>()

const embersStore = useEmbersStore()
</script>
