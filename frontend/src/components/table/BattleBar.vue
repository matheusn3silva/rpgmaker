<template>
  <!-- Batalha: rodada e de quem é a vez (ou a rolagem da iniciativa), sempre à vista (toque abre o painel Batalha) -->
  <div class="hud pointer-events-auto flex max-w-full items-center gap-2 rounded-xl p-1.5 pl-3 shadow-lg" role="status" data-testid="battle-bar">
    <button
      type="button"
      class="flex min-w-0 items-center gap-2 text-left focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      data-tip="Ver a ordem dos turnos"
      @click="$emit('open')"
    >
      <AppIcon name="swords" :size="18" class="hud-accent shrink-0" />
      <span class="hud-text truncate text-sm font-semibold">{{ status }}</span>
    </button>
    <!-- O pedido de rolagem: aparece sozinho quando uma peça minha precisa rolar a iniciativa -->
    <BaseButton
      v-if="pending.length"
      size="sm"
      class="shrink-0 whitespace-nowrap"
      :disabled="busy"
      :data-tip="`Rolar a iniciativa de ${pending.map((t) => t.name).join(', ')}`"
      data-tip-end
      data-testid="bar-roll-initiative"
      @click="$emit('roll', pending.map((t) => t.id))"
    >
      <AppIcon name="dice" :size="14" /> Rolar iniciativa
    </BaseButton>
    <BaseButton v-else-if="canEnd" size="sm" class="shrink-0 whitespace-nowrap" :disabled="busy" @click="$emit('end-turn')">
      <AppIcon name="check" :size="14" /> Finalizar ação
    </BaseButton>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { battleStatus, myPendingRolls } from '@/domain/battle'
import type { BoardCombat, BoardToken } from '@/types/table.types'

const props = defineProps<{ combat: BoardCombat; tokens: BoardToken[]; canEnd: boolean; myId?: number; busy?: boolean }>()
defineEmits<{ open: []; 'end-turn': []; roll: [tokenIds: number[]] }>()

const status = computed(() => battleStatus(props.combat, props.tokens))
/** Minhas peças que ainda precisam rolar a iniciativa. */
const pending = computed(() => myPendingRolls(props.combat, props.tokens, props.myId))
</script>
