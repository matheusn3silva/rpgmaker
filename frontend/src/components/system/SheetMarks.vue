<template>
  <!-- Marcas de um campo da ficha (ex.: testes contra a morte): bolinhas; tocar marca até ela, tocar na última marcada desmarca -->
  <div class="flex flex-wrap items-center gap-1.5" role="group" :aria-label="`${label}: ${value} de ${marks}`">
    <template v-for="i in marks" :key="i">
      <button
        v-if="editable"
        type="button"
        class="size-6 rounded-full border-2 border-accent transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-60"
        :class="i <= value ? 'bg-accent' : 'bg-transparent hover:bg-accent-soft'"
        :aria-label="`${label}: marcar ${i} de ${marks}`"
        :aria-pressed="i <= value"
        :disabled="disabled"
        :data-testid="`mark-${i}`"
        @click="$emit('change', marksAfterTap(value, i - 1))"
      />
      <span v-else class="size-4 rounded-full border-2 border-accent" :class="i <= value ? 'bg-accent' : 'bg-transparent'" aria-hidden="true" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { marksAfterTap } from '@/domain/system-sheet'

defineProps<{
  marks: number
  /** Quantas estão marcadas. */
  value: number
  label: string
  /** Bolinhas que se tocam (no formulário e, para o dono ou o Mestre, na mesa). */
  editable?: boolean
  disabled?: boolean
}>()
defineEmits<{ change: [value: number] }>()
</script>
