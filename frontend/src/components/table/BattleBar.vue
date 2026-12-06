<template>
  <!-- Batalha em andamento: rodada e de quem é a vez, sempre à vista (toque abre o painel Batalha) -->
  <div class="hud pointer-events-auto flex max-w-full items-center gap-2 rounded-xl p-1.5 pl-3 shadow-lg" role="status" data-testid="battle-bar">
    <button
      type="button"
      class="flex min-w-0 items-center gap-2 text-left focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      title="Ver a ordem dos turnos"
      @click="$emit('open')"
    >
      <AppIcon name="swords" :size="18" class="hud-accent shrink-0" />
      <span class="hud-text truncate text-sm font-semibold">{{ status }}</span>
    </button>
    <BaseButton v-if="canEnd" size="sm" :disabled="busy" @click="$emit('end-turn')">
      <AppIcon name="check" :size="14" /> Finalizar ação
    </BaseButton>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { battleStatus } from '@/domain/battle'
import type { BoardCombat, BoardToken } from '@/types/table.types'

const props = defineProps<{ combat: BoardCombat; tokens: BoardToken[]; canEnd: boolean; busy?: boolean }>()
defineEmits<{ open: []; 'end-turn': [] }>()

const status = computed(() => battleStatus(props.combat, props.tokens))
</script>
