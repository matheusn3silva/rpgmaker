<template>
  <div v-if="!character.history" class="rounded-md border border-dashed border-line-strong p-6 text-center">
    <p class="text-sm text-fg-faint">Nenhuma história escrita ainda.</p>
    <BaseButton variant="ghost" size="sm" class="mt-2" :to="`/characters/${character.id}/edit?tab=history`">
      <AppIcon name="edit" :size="14" /> Escrever história
    </BaseButton>
  </div>

  <!-- História renderizada em Markdown -->
  <LongText v-else :html="renderedHistory" label="História" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LongText from '@/components/ui/LongText.vue'
import { renderMarkdown } from '@/utils/markdown'
import type { Character } from '@/types/character.types'

const props = defineProps<{ character: Character }>()

// Markdown → HTML sanitizado (protege o v-html contra XSS)
const renderedHistory = computed(() => renderMarkdown(props.character.history))
</script>

