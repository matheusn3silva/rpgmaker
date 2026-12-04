<template>
  <span class="inline-flex items-center gap-2 font-decorative font-bold text-accent" :class="SIZES[size]">
    <!-- O SVG do logo é branco: no tema claro é invertido para continuar visível -->
    <img v-if="withLogo" src="@/assets/images/logo.svg" alt="" class="invert opacity-75 dark:invert-0 dark:opacity-90" :class="LOGO_SIZES[size]" />
    RPG Maker
  </span>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ size?: 'sm' | 'lg'; withLogo?: boolean }>(), { size: 'sm', withLogo: true })

const SIZES = { sm: 'text-base tracking-[0.08em]', lg: 'text-3xl sm:text-4xl tracking-[0.08em]' } as const
const LOGO_SIZES = { sm: 'w-5', lg: 'w-9' } as const
</script>
