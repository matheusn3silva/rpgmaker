<template>
  <article class="space-y-4" :aria-labelledby="titleId">
    <header v-if="!compact">
      <h2 :id="titleId" class="font-display text-xl font-bold text-fg sm:text-2xl">{{ topic.title }}</h2>
      <p class="mt-1 text-fg-muted">{{ topic.summary }}</p>
    </header>
    <p v-else :id="titleId" class="text-sm text-fg-muted">{{ topic.summary }}</p>

    <figure class="relative">
      <TutorialAnimation :topic="topic.id" :label="`Animação de exemplo: ${topic.title}`" :paused="paused" />
      <button
        type="button"
        class="absolute right-2 bottom-2 flex size-8 items-center justify-center rounded-full border border-line bg-surface/90 text-fg-muted shadow hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :aria-label="paused ? 'Continuar animação' : 'Pausar animação'"
        :title="paused ? 'Continuar' : 'Pausar'"
        @click="paused = !paused"
      >
        <AppIcon :name="paused ? 'play' : 'pause'" :size="14" />
      </button>
    </figure>

    <ol class="space-y-2.5">
      <li v-for="(step, i) in topic.steps" :key="i" class="flex gap-3">
        <span
          class="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-bg text-xs font-bold text-on-accent"
          aria-hidden="true"
        >
          {{ i + 1 }}
        </span>
        <p class="text-fg" :class="compact ? 'text-sm' : ''"><RichText :text="step" /></p>
      </li>
    </ol>

    <div v-if="topic.master" class="flex gap-2.5 rounded-lg border border-accent/30 bg-accent-soft px-3 py-2.5">
      <AppIcon name="crown" :size="16" class="mt-0.5 shrink-0 text-accent" />
      <p class="text-fg" :class="compact ? 'text-sm' : ''">
        <strong class="font-semibold">Só o Mestre:</strong> <RichText :text="topic.master" />
      </p>
    </div>

    <ul v-if="topic.tips?.length" class="space-y-1.5 rounded-lg bg-raised px-3 py-2.5" aria-label="Dicas">
      <li v-for="(tip, i) in topic.tips" :key="i" class="flex gap-2 text-fg-muted" :class="compact ? 'text-sm' : ''">
        <AppIcon name="info" :size="15" class="mt-0.5 shrink-0 text-info" />
        <span><RichText :text="tip" /></span>
      </li>
    </ul>
  </article>
</template>

<script setup lang="ts">
import { defineComponent, h, ref, useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import TutorialAnimation from './TutorialAnimation.vue'
import { emphasis, type TutorialTopic } from '@/domain/tutorial'

/** `compact`: versão do painel da Mesa (sem título grande, texto menor). */
defineProps<{ topic: TutorialTopic; compact?: boolean }>()

const titleId = useId()
const paused = ref(false)

/** Texto com `**negrito**` e `` `código` `` renderizado sem v-html. */
const RichText = defineComponent({
  props: { text: { type: String, required: true } },
  setup(props) {
    return () =>
      emphasis(props.text).map((part) =>
        part.strong
          ? h('strong', { class: 'font-semibold text-fg' }, part.text)
          : part.code
            ? h('code', { class: 'rounded border border-line bg-surface px-1 py-0.5 font-mono text-[0.9em] text-fg' }, part.text)
            : part.text,
      )
  },
})
</script>
