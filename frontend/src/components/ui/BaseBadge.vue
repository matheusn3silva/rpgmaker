<template>
  <span
    class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap"
    :class="TONES[tone]"
  >
    <slot />
  </span>
</template>

<script setup lang="ts">
/** `master` (dourado) é só da Mesa: o token `--c-master` vem da paleta `html.vtt`. */
export type BadgeTone = 'neutral' | 'accent' | 'info' | 'success' | 'danger' | 'master'

withDefaults(defineProps<{ tone?: BadgeTone }>(), { tone: 'neutral' })

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-raised text-fg-muted',
  accent: 'bg-accent-soft text-accent',
  info: 'bg-info-soft text-info',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  master: 'bg-master/15 font-semibold text-master',
}
</script>
