<template>
  <!-- Título da página com o ícone do menu na cor dele (domain/sections.ts; as cores, em main.css) -->
  <div class="flex min-w-0 items-center gap-3" :data-section="section" data-testid="page-title">
    <span
      class="flex size-11 shrink-0 items-center justify-center rounded-xl border border-section/30 bg-section/12 text-section sm:size-12"
      aria-hidden="true"
      data-testid="page-title-icon"
    >
      <AppIcon :name="SECTIONS[section].icon" :size="24" />
    </span>
    <div class="min-w-0">
      <h1 class="break-words font-display text-2xl font-bold text-fg sm:text-3xl">
        <slot>{{ title }}</slot>
      </h1>
      <p v-if="subtitle" class="mt-0.5 text-sm text-fg-faint">{{ subtitle }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import { SECTIONS, type SectionKey } from '@/domain/sections'

defineProps<{ section: SectionKey; title?: string; subtitle?: string }>()
</script>
