<template>
  <!--
    Modo de mirar (habilidade com alvos): fica embaixo do mapa, no lugar das ferramentas.
    Tocar nas peças escolhe ou tira os alvos; "Usar" manda tudo de uma vez. Esc cancela.
  -->
  <div
    class="hud pointer-events-auto flex max-w-full flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-sm shadow-lg sm:self-center"
    role="status"
    aria-live="polite"
    data-testid="aim-bar"
  >
    <AppIcon name="target" :size="18" class="shrink-0 text-danger" />
    <span class="hud-text min-w-0 flex-1">
      <strong>{{ skillName }}</strong>: toque nas peças afetadas.
      <span class="block text-xs" data-testid="aim-count">{{ targetsCountLabel(count) }}<template v-if="summary"> · {{ summary }}</template></span>
    </span>
    <button type="button" class="hud-btn flex items-center gap-1.5 rounded-md px-2 py-1" data-testid="aim-cancel" @click="$emit('cancel')">
      <AppIcon name="x" :size="14" />
      Cancelar
    </button>
    <BaseButton size="sm" :disabled="!count || busy" data-testid="aim-confirm" @click="$emit('confirm')">
      Usar{{ count > 1 ? ` em ${count}` : '' }}
    </BaseButton>
  </div>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { targetsCountLabel } from '@/domain/skill-targeting'

defineProps<{
  skillName: string
  /** Quantas peças já foram escolhidas. */
  count: number
  /** O que a habilidade faz nos alvos ("Dano nos alvos · Atordoado…"). */
  summary?: string
  busy?: boolean
}>()
defineEmits<{ cancel: []; confirm: [] }>()
</script>
