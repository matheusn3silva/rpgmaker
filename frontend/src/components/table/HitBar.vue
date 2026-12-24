<template>
  <!--
    Dano e cura em várias peças (pedido do autor em 2026-12-24): fica embaixo do mapa, no lugar das
    ferramentas. Toque nos alvos no mapa ou no HUD de Vida, escolha o número e o tipo e aplique em
    todos de uma vez. Os alvos continuam escolhidos para o próximo golpe; "Pronto" (ou Esc) sai.
  -->
  <div
    class="hud pointer-events-auto flex max-w-full flex-col gap-2 rounded-lg px-3 py-2 text-sm shadow-lg sm:self-center"
    role="group"
    aria-label="Dano e cura"
    data-testid="hit-bar"
  >
    <div class="flex items-center gap-2">
      <AppIcon name="swords" :size="18" class="shrink-0 text-danger" />
      <span class="hud-text min-w-0 flex-1">
        <strong>Dano e cura</strong>: toque nos alvos, no mapa ou na Vida.
        <span class="block text-xs" aria-live="polite" data-testid="hit-count">{{ targetsCountLabel(count) }}</span>
      </span>
      <button v-if="count" type="button" class="hud-btn flex items-center gap-1.5 rounded-md px-2 py-1" data-testid="hit-clear" @click="$emit('clear')">
        <AppIcon name="x" :size="14" />
        Soltar
      </button>
      <button type="button" class="hud-btn flex items-center gap-1.5 rounded-md px-2 py-1" data-testid="hit-done" @click="$emit('close')">
        <AppIcon name="check" :size="14" />
        Pronto
      </button>
    </div>
    <HitControls :busy="busy" :disabled="!count" @hit="(input) => $emit('hit', input)" />
  </div>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import { targetsCountLabel } from '@/domain/skill-targeting'
import type { TokenHitInput } from '@/types/table.types'
import HitControls from './HitControls.vue'

defineProps<{
  /** Quantas peças estão escolhidas. */
  count: number
  busy?: boolean
}>()
defineEmits<{ hit: [input: TokenHitInput]; clear: []; close: [] }>()
</script>
