<template>
  <span class="inline-flex items-center gap-2 font-decorative font-bold" :class="[SIZES[size], TONES[tone]]">
    <!-- O SVG do logo é branco: sobre fundo claro ele é invertido para continuar visível -->
    <img v-if="withLogo" src="@/assets/images/logo.svg" alt="" :class="[LOGO_SIZES[size], LOGO_TONES[tone]]" />
    RPG Maker
  </span>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: 'sm' | 'lg'
    withLogo?: boolean
    /** `wood`: sobre o menu lateral (`.wood`): o texto na cor dele e o logo escurecido no menu claro. */
    tone?: 'accent' | 'wood'
  }>(),
  { size: 'sm', withLogo: true, tone: 'accent' },
)

const SIZES = { sm: 'text-base tracking-[0.06em]', lg: 'text-3xl sm:text-4xl tracking-[0.06em]' } as const
const LOGO_SIZES = { sm: 'w-5', lg: 'w-9' } as const
const TONES = { accent: 'text-accent', wood: 'text-wood-fg' } as const
const LOGO_TONES = { accent: 'invert dark:invert-0', wood: 'wood-logo' } as const
</script>
