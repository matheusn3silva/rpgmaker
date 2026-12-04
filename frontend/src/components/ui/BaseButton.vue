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
  primary: 'bg-accent-bg text-on-accent hover:bg-accent-bg-hover font-semibold shadow-sm',
  secondary: 'border border-line text-fg-muted hover:text-fg hover:border-line-strong hover:bg-raised',
  ghost: 'text-fg-muted hover:text-fg hover:bg-raised',
  danger: 'bg-danger-bg text-white hover:bg-danger-bg-hover font-semibold',
  'danger-ghost': 'text-fg-muted hover:text-danger hover:bg-danger-soft',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'text-xs px-3 py-1.5 gap-1.5',
  md: 'text-sm px-4 py-2.5 gap-2',
  icon: 'p-2',
}

const classes = computed(() => [
  'inline-flex items-center justify-center rounded-lg transition-colors select-none',
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60',
  'disabled:opacity-50 disabled:cursor-not-allowed',
  VARIANTS[props.variant],
  SIZES[props.size],
  props.block && 'w-full',
])
</script>
