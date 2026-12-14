<template>
  <!--
    Ações da peça, no pé do cartão do topo da Ficha (o cartão solto da peça saiu em
    2026-12-14: "toda parte de ficha e combate fica na aba fixa"). Ícones pequenos com dica:
    tamanho (− e +), centralizar, duplicar, abrir a ficha completa e tirar da mesa.
  -->
  <div class="mt-3 flex items-center gap-1 border-t border-line pt-2.5" data-testid="sheet-token-actions">
    <template v-if="canControl">
      <button
        type="button"
        class="vtt-step size-7"
        aria-label="Diminuir a peça"
        data-tip="Diminuir a peça"
        data-tip-start
        :disabled="token.size <= TOKEN_SIZE.min"
        @click="$emit('resize', token.size - 1)"
      >
        <AppIcon name="minus" :size="14" />
      </button>
      <span class="min-w-12 text-center text-sm text-fg tabular-nums" aria-live="polite" data-testid="sheet-token-size">
        <span class="sr-only">Tamanho: </span>{{ token.size }} × {{ token.size }}
      </span>
      <button
        type="button"
        class="vtt-step size-7"
        aria-label="Aumentar a peça"
        data-tip="Aumentar a peça"
        :disabled="token.size >= TOKEN_SIZE.max"
        @click="$emit('resize', token.size + 1)"
      >
        <AppIcon name="plus" :size="14" />
      </button>
    </template>

    <span class="ml-auto flex items-center gap-0.5">
      <button type="button" :class="ICON" aria-label="Centralizar no mapa" data-tip="Centralizar no mapa" data-testid="sheet-token-center" @click="$emit('center')">
        <AppIcon name="locate" :size="16" />
      </button>
      <button
        v-if="canControl"
        type="button"
        :class="ICON"
        :aria-label="duplicateTip"
        :data-tip="duplicateTip"
        data-tip-end
        :disabled="busy"
        data-testid="sheet-token-duplicate"
        @click="$emit('duplicate')"
      >
        <AppIcon name="copy" :size="16" />
      </button>
      <RouterLink
        v-if="token.character && isMine"
        :to="`/characters/${token.character.id}`"
        :class="ICON"
        aria-label="Abrir a ficha completa"
        data-tip="Abrir a ficha completa"
        data-tip-end
      >
        <AppIcon name="scroll" :size="16" />
      </RouterLink>
      <button
        v-if="canControl"
        type="button"
        :class="[ICON_BASE, 'hover:bg-danger-soft hover:text-danger']"
        aria-label="Tirar da mesa"
        data-tip="Tirar da mesa"
        data-tip-end
        data-testid="sheet-token-remove"
        @click="$emit('remove')"
      >
        <AppIcon name="trash" :size="16" />
      </button>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { TOKEN_SIZE } from '@/domain/board'
import type { BoardToken } from '@/types/table.types'

const props = defineProps<{
  token: BoardToken
  /** Quem controla a peça (o dono ou o Mestre): muda o tamanho, duplica e tira. */
  canControl: boolean
  /** A peça é de um personagem seu: o atalho para a ficha completa. */
  isMine: boolean
  busy?: boolean
}>()
defineEmits<{ resize: [size: number]; center: []; duplicate: []; remove: [] }>()

const ICON_BASE =
  'flex size-8 items-center justify-center rounded-md text-fg-muted focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-50'
const ICON = `${ICON_BASE} hover:bg-panel-active hover:text-fg`

const duplicateTip = computed(() => (props.token.character ? 'Duplicar (clonagem: mesma ficha, Vida própria) · Ctrl+C e Ctrl+V' : 'Duplicar · Ctrl+C e Ctrl+V'))
</script>
