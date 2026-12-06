<template>
  <!--
    Painel sobre o tabuleiro. Computador: janela à direita (ou no canto inferior
    esquerdo, `dock="bottom-left"`, como o chat); arraste pelo título para mover e
    pela alça de baixo para mudar a altura.
    Celular: "gaveta" que sobe de baixo (o tabuleiro continua visível em cima);
    a alça de cima muda a altura. A largura não muda.
    Moldura de madeira (segue "Madeira da mesa"), com o conteúdo numa folha por cima.
  -->
  <section
    ref="panel"
    class="wood-panel pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex max-h-[62dvh] flex-col overflow-hidden rounded-t-xl border shadow-2xl sm:absolute sm:inset-x-auto sm:w-[22rem] sm:rounded-xl"
    :class="
      dock === 'bottom-left'
        ? 'sm:bottom-3 sm:left-3 sm:max-h-[calc(100dvh-5.5rem)]'
        : 'sm:top-16 sm:right-3 sm:bottom-auto sm:max-h-[calc(100dvh-10rem)]'
    "
    :style="style"
    :aria-labelledby="titleId"
    role="dialog"
    @keydown.esc="$emit('close')"
  >
    <!-- Celular: alça para subir/descer a gaveta -->
    <div
      class="flex shrink-0 cursor-ns-resize touch-none justify-center bg-panel-shade pt-1.5 pb-0.5 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none sm:hidden"
      role="separator"
      aria-orientation="horizontal"
      tabindex="0"
      :aria-label="`Altura de ${title}: arraste ou use as setas`"
      data-testid="panel-resize-top"
      @pointerdown="startResize"
      @keydown="resizeKey"
    >
      <span class="h-1.5 w-10 rounded-full bg-panel-line" />
    </div>
    <header
      class="flex items-center gap-2 bg-panel-shade px-4 py-2.5 sm:cursor-move sm:select-none"
      data-testid="panel-header"
      @pointerdown="startMove"
    >
      <span
        class="-ml-2 hidden rounded p-0.5 text-panel-muted focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none sm:block"
        tabindex="0"
        role="button"
        :aria-label="`Mover ${title}: arraste ou use as setas`"
        title="Arraste para mover"
        @keydown="moveKey"
      >
        <AppIcon name="grip" :size="16" />
      </span>
      <AppIcon v-if="icon" :name="icon" :size="18" class="text-panel-accent" />
      <h2 :id="titleId" class="mr-auto font-display text-base font-bold text-panel-fg">{{ title }}</h2>
      <slot name="actions" />
      <button
        v-if="customized"
        type="button"
        class="rounded-md p-1.5 text-panel-muted hover:bg-panel-active hover:text-panel-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :aria-label="`Voltar ${title} ao lugar e tamanho de sempre`"
        title="Voltar ao lugar e tamanho de sempre"
        data-testid="panel-reset"
        @click="reset"
      >
        <AppIcon name="reset" :size="16" />
      </button>
      <button
        type="button"
        class="rounded-md p-1.5 text-panel-muted hover:bg-panel-active hover:text-panel-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :aria-label="`Fechar ${title}`"
        @click="$emit('close')"
      >
        <AppIcon name="x" :size="18" />
      </button>
    </header>
    <div class="min-h-0 flex-1 overscroll-contain px-4 py-3" :class="[bodyClass ?? 'overflow-y-auto', !bare && 'panel-sheet']" data-testid="panel-body">
      <slot />
    </div>
    <!-- Computador: alça para mudar a altura -->
    <div
      class="hidden h-3 shrink-0 cursor-ns-resize touch-none items-center justify-center bg-panel-shade focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none sm:flex"
      role="separator"
      aria-orientation="horizontal"
      tabindex="0"
      :aria-label="`Altura de ${title}: arraste ou use as setas`"
      title="Arraste para mudar a altura"
      data-testid="panel-resize-bottom"
      @pointerdown="startResize"
      @keydown="resizeKey"
    >
      <span class="h-1 w-10 rounded-full bg-panel-line" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'
import { useMovablePanel } from '@/composables/useMovablePanel'

/**
 * `bodyClass`: troca a rolagem do corpo (o chat rola só a lista de mensagens).
 * `dock`: onde a janela fica no computador (no celular, sempre a gaveta de baixo).
 * `layoutKey`: nome com que o lugar e a altura ficam salvos (padrão: o título).
 * `bare`: sem a folha (o conteúdo fica direto na madeira). O chat usa
 *   assim: as mensagens são cartas soltas sobre a madeira.
 */
const props = defineProps<{ title: string; icon?: IconName; bodyClass?: string; dock?: 'right' | 'bottom-left'; layoutKey?: string; bare?: boolean }>()
defineEmits<{ close: [] }>()

const titleId = useId()
const panel = useTemplateRef<HTMLElement>('panel')
const { style, customized, reset, startMove, startResize, moveKey, resizeKey } = useMovablePanel(() => props.layoutKey ?? props.title, panel)
</script>
