<template>
  <!--
    Painel sobre o tabuleiro. Computador: janela à direita (ou no canto inferior
    esquerdo, `dock="bottom-left"`, como o chat).
    Celular: "gaveta" que sobe de baixo (o tabuleiro continua visível em cima).
  -->
  <section
    class="pointer-events-auto fixed inset-x-0 bottom-0 z-30 flex max-h-[62dvh] flex-col overflow-hidden rounded-t-xl border border-line-strong bg-surface shadow-2xl sm:absolute sm:inset-x-auto sm:w-[22rem] sm:rounded-xl"
    :class="
      dock === 'bottom-left'
        ? 'sm:bottom-3 sm:left-3 sm:max-h-[calc(100dvh-5.5rem)]'
        : 'sm:top-16 sm:right-3 sm:bottom-auto sm:max-h-[calc(100dvh-10rem)]'
    "
    :aria-labelledby="titleId"
    role="dialog"
    @keydown.esc="$emit('close')"
  >
    <header class="flex items-center gap-2 border-b border-line-strong bg-hud px-4 py-2.5">
      <AppIcon v-if="icon" :name="icon" :size="18" class="text-accent" />
      <h2 :id="titleId" class="mr-auto font-display text-base font-bold text-fg">{{ title }}</h2>
      <slot name="actions" />
      <button
        type="button"
        class="rounded-md p-1.5 text-fg-muted hover:bg-hud-hover hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :aria-label="`Fechar ${title}`"
        @click="$emit('close')"
      >
        <AppIcon name="x" :size="18" />
      </button>
    </header>
    <div class="min-h-0 flex-1 overscroll-contain px-4 py-3" :class="bodyClass ?? 'overflow-y-auto'">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import AppIcon, { type IconName } from '@/components/ui/AppIcon.vue'

/**
 * `bodyClass`: troca a rolagem do corpo (o chat rola só a lista de mensagens).
 * `dock`: onde a janela fica no computador (no celular, sempre a gaveta de baixo).
 */
defineProps<{ title: string; icon?: IconName; bodyClass?: string; dock?: 'right' | 'bottom-left' }>()
defineEmits<{ close: [] }>()

const titleId = useId()
</script>
