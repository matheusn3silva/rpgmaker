<template>
  <!--
    Começar a batalha (Mestre; desde 2026-12-24 o painel Batalha saiu e tudo fica no HUD de Vida):
    fica embaixo do mapa, no lugar das ferramentas. As peças vivas já vêm marcadas; tocar nelas, no
    mapa ou na Vida, tira ou põe na batalha. "Rolar iniciativa" começa; Esc ou "Cancelar" sai.
  -->
  <div
    class="hud pointer-events-auto flex max-w-full flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-sm shadow-lg sm:self-center"
    role="status"
    aria-live="polite"
    data-testid="battle-start-bar"
  >
    <AppIcon name="swords" :size="18" class="hud-accent shrink-0" />
    <span class="hud-text min-w-0 flex-1">
      <strong>Batalha</strong>: toque em quem entra, no mapa ou na Vida.
      <span class="block text-xs" data-testid="battle-start-count">{{ targetsCountLabel(count) }}</span>
    </span>
    <button type="button" class="hud-btn flex items-center gap-1.5 rounded-md px-2 py-1" data-testid="battle-start-cancel" @click="$emit('cancel')">
      <AppIcon name="x" :size="14" />
      Cancelar
    </button>
    <BaseButton size="sm" :disabled="!count || busy" data-testid="battle-start-confirm" @click="$emit('confirm')">
      <AppIcon name="dice" :size="14" /> Rolar iniciativa
    </BaseButton>
  </div>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { targetsCountLabel } from '@/domain/skill-targeting'

defineProps<{
  /** Quantas peças entram. */
  count: number
  busy?: boolean
}>()
defineEmits<{ cancel: []; confirm: [] }>()
</script>
