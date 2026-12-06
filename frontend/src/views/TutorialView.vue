<template>
  <AppLayout>
    <div class="mx-auto max-w-5xl">
      <header class="mb-5">
        <h1 class="font-display text-2xl font-bold text-fg sm:text-3xl">Tutorial</h1>
        <p class="mt-1 text-fg-muted">Como usar cada parte do app, passo a passo.</p>
      </header>

      <!-- Celular e tablet: abas que rolam na horizontal -->
      <BaseTabs v-model="current" :tabs="TABS" class="mb-5 lg:hidden" />

      <div class="lg:grid lg:grid-cols-[14rem_1fr] lg:gap-8">
        <!-- Computador: lista agrupada -->
        <nav class="hidden lg:block" aria-label="Temas do tutorial">
          <div v-for="group in GROUPS" :key="group.id" class="mb-5">
            <h2 class="mb-1.5 px-3 font-display text-xs font-bold tracking-wider text-fg-muted uppercase">{{ group.label }}</h2>
            <ul class="space-y-0.5">
              <li v-for="t in group.topics" :key="t.id">
                <button
                  type="button"
                  class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
                  :class="t.id === current ? 'bg-accent-soft text-fg' : 'text-fg-muted hover:bg-raised hover:text-fg'"
                  :aria-current="t.id === current ? 'true' : undefined"
                  @click="current = t.id"
                >
                  <AppIcon :name="t.icon" :size="16" :class="t.id === current ? 'text-accent' : ''" />
                  {{ t.label }}
                </button>
              </li>
            </ul>
          </div>
        </nav>

        <BaseCard class="min-w-0">
          <TutorialTopicView :key="topic.id" :topic="topic" />

          <footer class="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
            <BaseButton v-if="previous" variant="ghost" size="sm" @click="current = previous.id">
              <AppIcon name="chevron-left" :size="16" /> {{ previous.label }}
            </BaseButton>
            <span v-else />
            <BaseButton v-if="next" variant="secondary" size="sm" @click="current = next.id">
              {{ next.label }} <AppIcon name="chevron-right" :size="16" />
            </BaseButton>
          </footer>
        </BaseCard>
      </div>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseCard from '@/components/ui/BaseCard.vue'
import BaseTabs from '@/components/ui/BaseTabs.vue'
import TutorialTopicView from '@/components/tutorial/TutorialTopicView.vue'
import { findTopic, topicsOf, TUTORIAL_TOPICS, type TutorialTopicId } from '@/domain/tutorial'

const route = useRoute()
const router = useRouter()

const TABS = TUTORIAL_TOPICS.map((t) => ({ id: t.id, label: t.label }))
const GROUPS = [
  { id: 'app', label: 'No app', topics: topicsOf('app') },
  { id: 'mesa', label: 'Na mesa', topics: topicsOf('mesa') },
] as const

/** A aba aberta fica na URL (`/tutorial?t=chat`): dá para mandar o link de uma aba. */
const current = computed<TutorialTopicId>({
  get: () => findTopic(route.query.t).id,
  set: (id) => {
    router.replace({ query: { ...route.query, t: id } })
    window.scrollTo?.({ top: 0, behavior: 'smooth' })
  },
})

const topic = computed(() => findTopic(current.value))
const index = computed(() => TUTORIAL_TOPICS.findIndex((t) => t.id === current.value))
const previous = computed(() => TUTORIAL_TOPICS[index.value - 1])
const next = computed(() => TUTORIAL_TOPICS[index.value + 1])
</script>
