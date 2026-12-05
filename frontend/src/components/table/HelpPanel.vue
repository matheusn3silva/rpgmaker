<template>
  <FloatingPanel title="Ajuda" icon="help" @close="$emit('close')">
    <BaseTabs v-model="topicId" :tabs="TABS" class="-mx-1 mb-4" />
    <TutorialTopicView :key="topic.id" :topic="topic" compact />
    <RouterLink
      :to="{ name: 'tutorial', query: { t: topic.id } }"
      target="_blank"
      class="mt-4 flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold text-accent hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
    >
      <AppIcon name="book" :size="16" /> Ver todos os tutoriais
    </RouterLink>
  </FloatingPanel>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import FloatingPanel from './FloatingPanel.vue'
import TutorialTopicView from '@/components/tutorial/TutorialTopicView.vue'
import { findTopic, topicsOf, type TutorialTopicId } from '@/domain/tutorial'

/** Abre no tema do que a pessoa estava usando (ver `topicForPanel`). */
const topicId = defineModel<TutorialTopicId>('topic', { required: true })
defineEmits<{ close: [] }>()

const TABS = topicsOf('mesa').map((t) => ({ id: t.id, label: t.label }))
const topic = computed(() => findTopic(topicId.value))
</script>
