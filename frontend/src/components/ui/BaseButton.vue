<template>
  <RouterLink v-if="to" :to="to" :class="classes">
    <slot />
  </RouterLink>
  <button v-else :type="type" :disabled="disabled || loading" :class="classes" :aria-busy="loading || undefined">
    <span
      v-if="loading"
      class="size-3.5 rounded-full border-2 border-current border-r-transparent animate-spin"
      aria-hidden="true"
    />
    <slot />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-ghost'
export type ButtonSize = 'sm' | 'md' | 'icon'

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariant
    size?: ButtonSize
    /** Quando informado, renderiza um link do router com a aparência de botão. */
    to?: RouteLocationRaw
    type?: 'button' | 'submit'
    block?: boolean
    loading?: boolean
    disabled?: boolean
  }>(),
  { variant: 'primary', size: 'md', type: 'button' },
)

const VARIANTS: Record<ButtonVariant, string> = {
  // Ouro envelhecido com leve relevo (brilho em cima, sombra embaixo)
  primary:
    'bg-linear-to-b from-accent-bg-hover to-accent-bg text-on-accent border border-black/15 font-semibold '
    + 'shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_1px_2px_rgb(0_0_0/0.15)] hover:brightness-105',
  secondary: 'border border-line text-fg-muted hover:text-fg hover:border-line-strong hover:bg-raised',
  ghost: 'text-fg-muted hover:text-fg hover:bg-raised',
  danger: 'bg-danger-bg text-on-danger hover:bg-danger-bg-hover border border-black/15 font-semibold',
  'danger-ghost': 'text-fg-muted hover:text-danger hover:bg-danger-soft',
}

const SIZES: Record<ButtonSize, string> = {
  // Fonte dos títulos nos botões com texto: Cinzel no Roxo e nas madeiras (clima medieval);
  // no Claro e no Escuro (visual Moderno), a fonte do texto, sem o espaçamento largo
  sm: 'font-display text-xs tracking-wide px-3 py-1.5 gap-1.5',
  md: 'font-display text-sm tracking-wide px-4 py-2.5 gap-2',
  icon: 'p-2',
}

const classes = computed(() => [
  'inline-flex items-center justify-center rounded-md transition select-none',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60',
  'disabled:opacity-50 disabled:cursor-not-allowed',
  VARIANTS[props.variant],
  SIZES[props.size],
  props.block && 'w-full',
])
</script>
