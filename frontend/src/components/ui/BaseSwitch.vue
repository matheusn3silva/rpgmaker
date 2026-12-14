<template>
  <!-- Chave de ligar e desligar com o nome e a explicação ao lado (Configurações: Dados 3D, Fundo animado) -->
  <div class="flex items-start gap-3">
    <div class="min-w-0 flex-1">
      <p :id="labelId" class="text-sm font-medium text-fg">{{ label }}</p>
      <p v-if="hint" :id="hintId" class="text-sm text-fg-muted">{{ hint }}</p>
    </div>
    <button
      type="button"
      role="switch"
      :aria-checked="modelValue"
      :aria-labelledby="labelId"
      :aria-describedby="hint ? hintId : undefined"
      class="relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      :class="modelValue ? 'border-accent bg-accent' : 'border-line-strong bg-raised'"
      :data-testid="testid"
      @click="$emit('update:modelValue', !modelValue)"
    >
      <span
        class="inline-block size-4.5 rounded-full shadow transition-transform motion-reduce:transition-none"
        :class="modelValue ? 'translate-x-5.5 bg-surface' : 'translate-x-0.5 bg-fg-muted'"
        aria-hidden="true"
      />
    </button>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ modelValue: boolean; label: string; hint?: string; testid?: string }>()
defineEmits<{ 'update:modelValue': [value: boolean] }>()

const labelId = useId()
const hintId = useId()
</script>
