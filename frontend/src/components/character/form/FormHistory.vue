<template>
  <div class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="inline-flex rounded-md border border-line p-0.5" role="group" aria-label="Modo">
        <button
          v-for="mode in MODES"
          :key="mode.id"
          type="button"
          class="rounded-md px-3 py-1 text-xs font-medium transition-colors"
          :class="current === mode.id ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg'"
          :aria-pressed="current === mode.id"
          @click="current = mode.id"
        >
          {{ mode.label }}
        </button>
      </div>
      <p class="text-xs text-fg-faint">
        Markdown: <code># Título</code>, <code>**negrito**</code>, <code>*itálico*</code>, <code>- lista</code>
      </p>
    </div>

    <BaseTextarea
      v-if="current === 'write'"
      v-model="history"
      :rows="16"
      mono
      :placeholder="props.placeholder ?? PLACEHOLDER"
    />
    <div v-else class="min-h-64 rounded-md border border-line bg-raised p-4">
      <LongText v-if="history.trim()" :html="rendered" label="Pré-visualização" />
      <p v-else class="text-sm text-fg-faint">Nada para pré-visualizar ainda.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import LongText from '@/components/ui/LongText.vue'
import { renderMarkdown } from '@/utils/markdown'

const history = defineModel<string>({ required: true })
/** Texto de exemplo (padrão: o da história do personagem). */
const props = defineProps<{ placeholder?: string }>()

const MODES = [
  { id: 'write', label: 'Escrever' },
  { id: 'preview', label: 'Pré-visualizar' },
] as const
const current = ref<(typeof MODES)[number]['id']>('write')

const PLACEHOLDER = `# Origem
Nascido numa pequena vila...

## Motivação
- Encontrar a verdade sobre a queda`

// Mesmo renderizador (sanitizado) da ficha, então a prévia é fiel ao resultado
const rendered = computed(() => renderMarkdown(history.value))
</script>
