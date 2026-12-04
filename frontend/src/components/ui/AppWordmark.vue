<template>
  <span class="inline-flex items-center gap-2 font-display font-bold uppercase text-accent" :class="SIZES[size]">
    <!-- O SVG do logo é branco: no tema claro é invertido para continuar visível -->
    <img v-if="withLogo" src="@/assets/images/logo.svg" alt="" class="invert dark:invert-0" :class="LOGO_SIZES[size]" />
    RPG Maker
  </span>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ size?: 'sm' | 'lg'; withLogo?: boolean }>(), { size: 'sm', withLogo: true })

const SIZES = { sm: 'text-sm tracking-[0.2em]', lg: 'text-3xl tracking-[0.25em]' } as const
const LOGO_SIZES = { sm: 'w-5', lg: 'w-9' } as const
</script>
