<template>
  <!--
    Texto longo (a história) com a rolagem dentro da própria caixa: a página não cresce com o
    texto, e as abas e os botões continuam à mão. `html` já vem sanitizado (renderMarkdown).
  -->
  <div class="relative">
    <!-- tabindex: para rolar também pelo teclado (setas, Page Down, Home e End) -->
    <div
      ref="box"
      role="region"
      :aria-label="label"
      tabindex="0"
      class="prose-rpg max-h-[65dvh] overflow-y-auto rounded-md pr-3 break-words focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      @scroll.passive="onScroll"
      v-html="html"
    />
    <button
      v-if="scrolled"
      type="button"
      class="absolute right-5 bottom-3 inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-2 text-sm font-medium text-fg shadow-md hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      @click="toStart"
    >
      <AppIcon name="chevron-up" :size="14" /> Voltar ao início
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import AppIcon from './AppIcon.vue'

defineProps<{
  /** HTML pronto e seguro (saída do `renderMarkdown`). */
  html: string
  /** Nome da região para o leitor de tela (ex.: "História"). */
  label: string
}>()

/** Rolagem (px) a partir da qual o "Voltar ao início" aparece. */
const SHOW_BUTTON_AFTER = 300

const box = ref<HTMLElement | null>(null)
const scrolled = ref(false)

function onScroll() {
  scrolled.value = (box.value?.scrollTop ?? 0) > SHOW_BUTTON_AFTER
}

/** Vai direto (sem animar: numa história longa seriam dezenas de telas) e deixa o foco no texto. */
function toStart() {
  if (!box.value) return
  box.value.scrollTop = 0
  scrolled.value = false
  box.value.focus({ preventScroll: true })
}
</script>
