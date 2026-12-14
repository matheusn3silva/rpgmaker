<template>
  <!--
    Painel da Mesa (Peças, Ficha, Batalha… e o chat).
    Computador: encaixado numa lateral, da barra de cima até o pé da tela, sem cobrir o
    mapa (o mapa ocupa o espaço que sobra). `side="left"` é a gaveta das funções;
    `side="right"`, o chat. A borda de dentro muda a largura (fica salva por lado).
    Se a gaveta e o chat, somados, não couberem ao lado do mapa (tela de 1024 px com os
    dois alargados), os dois encolhem juntos até o mínimo de cada lado.
    Celular: "gaveta" que sobe de baixo (o mapa continua visível em cima); a alça de
    cima muda a altura.
    Dicas: o painel que passa o slot `tips` ganha o (i) no cabeçalho; as explicações ficam
    ali, fechadas, para a interface ficar limpa (pedido do autor em 2026-12-14).
  -->
  <section
    ref="panel"
    class="vtt-panel pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex max-h-[62dvh] flex-col rounded-t-xl border shadow-2xl sm:relative sm:inset-auto sm:z-20 sm:h-full sm:max-h-none sm:rounded-none sm:border-y-0 sm:shadow-none"
    :class="side === 'right' ? 'sm:border-r-0' : 'sm:border-l-0'"
    :style="style"
    :aria-labelledby="titleId"
    :data-side="side"
    data-testid="table-drawer"
    @keydown.esc="$emit('close')"
  >
    <!-- Celular: alça para subir/descer a gaveta -->
    <div
      class="flex shrink-0 cursor-ns-resize touch-none justify-center rounded-t-xl pt-1.5 pb-0.5 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none sm:hidden"
      role="separator"
      aria-orientation="horizontal"
      tabindex="0"
      :aria-label="`Altura de ${title}: arraste ou use as setas`"
      data-testid="panel-resize-top"
      @pointerdown="startResize"
      @keydown="resizeKey"
    >
      <span class="h-1.5 w-10 rounded-full bg-line-strong" />
    </div>

    <header class="tips-down flex shrink-0 items-center gap-2 border-b border-line px-3 py-2 sm:min-h-12 sm:px-4" data-testid="panel-header">
      <AppIcon v-if="icon && !hideTitle" :name="icon" :size="18" class="shrink-0 text-accent" />
      <h2 :id="titleId" class="mr-auto truncate text-base font-semibold text-fg" :class="hideTitle && 'sr-only'">{{ title }}</h2>
      <slot name="actions" />
      <button
        v-if="$slots.tips"
        type="button"
        class="flex size-8 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="tipsOpen ? 'bg-accent-soft text-accent' : 'text-fg-muted hover:bg-panel-active hover:text-fg'"
        :aria-expanded="tipsOpen"
        :aria-controls="tipsId"
        :aria-label="tipsTitle"
        :data-tip="tipsTitle"
        data-tip-end
        data-testid="panel-tips-toggle"
        @click="tipsOpen = !tipsOpen"
      >
        <AppIcon name="info" :size="17" />
      </button>
      <button
        v-if="customized"
        type="button"
        :class="ICON_BUTTON"
        :aria-label="`Voltar ${title} ao tamanho de sempre`"
        data-tip="Voltar ao tamanho de sempre"
        data-tip-end
        data-testid="panel-reset"
        @click="reset"
      >
        <AppIcon name="reset" :size="16" />
      </button>
      <button type="button" :class="ICON_BUTTON" :aria-label="`Fechar ${title}`" data-tip="Fechar" data-tip-end @click="$emit('close')">
        <AppIcon name="x" :size="18" />
      </button>
    </header>

    <div class="min-h-0 flex-1 overscroll-contain" :class="bodyClass ?? 'overflow-y-auto px-4 py-3'" data-testid="panel-body">
      <!-- Dicas (abre pelo (i) do cabeçalho) -->
      <div v-if="tipsOpen && $slots.tips" :id="tipsId" class="vtt-card mb-3 shrink-0 p-3 text-sm text-fg-muted" data-testid="panel-tips">
        <p class="vtt-label mb-1.5">{{ tipsTitle }}</p>
        <slot name="tips" />
      </div>
      <slot />
    </div>

    <!-- Computador: a borda de dentro muda a largura (duplo clique volta ao padrão) -->
    <div
      class="group absolute inset-y-0 z-10 hidden w-3 cursor-ew-resize touch-none focus-visible:outline-none sm:block"
      :class="side === 'right' ? '-left-1.5' : '-right-1.5'"
      role="separator"
      aria-orientation="vertical"
      tabindex="0"
      :aria-valuenow="width"
      :aria-label="`Largura de ${title}: arraste ou use as setas`"
      data-testid="panel-resize-side"
      @pointerdown="startResize"
      @keydown="resizeKey"
      @dblclick="reset"
    >
      <span class="mx-auto block h-full w-0.5 transition-colors group-hover:bg-accent group-focus-visible:bg-accent" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, useId, useTemplateRef } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import { useDockedPanel } from '@/composables/useDockedPanel'
import type { DockSide } from '@/domain/panel-layout'

/**
 * `side`: lateral no computador (`left` = gaveta das funções; `right` = chat).
 * `bodyClass`: troca a rolagem e o espaçamento do corpo (o chat rola só as mensagens).
 * `layoutKey`: nome com que a altura da gaveta do celular fica salva (padrão: o título).
 * `hideTitle`: o título fica só para o leitor de tela (o chat põe as abas no lugar).
 * `tipsTitle`: nome do (i) das dicas (o slot `tips` é o conteúdo).
 */
const props = withDefaults(
  defineProps<{ title: string; icon?: IconName; side?: DockSide; bodyClass?: string; layoutKey?: string; hideTitle?: boolean; tipsTitle?: string }>(),
  { side: 'left', tipsTitle: 'Dicas' },
)
defineEmits<{ close: [] }>()

const ICON_BUTTON =
  'shrink-0 rounded-md p-1.5 text-fg-muted hover:bg-panel-active hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'

const titleId = useId()
const tipsId = useId()
/** Dicas abertas (o (i) do cabeçalho); começam fechadas. */
const tipsOpen = ref(false)
const panel = useTemplateRef<HTMLElement>('panel')
const { width, style, customized, reset, startResize, resizeKey } = useDockedPanel(
  () => props.layoutKey ?? props.title,
  () => props.side,
  panel,
)
</script>
