<template>
  <!--
    Batalha: só a rodada (ou a rolagem da iniciativa), sempre à vista; de quem é a vez fica na dica
    e no destaque do HUD de Vida (pedido do autor em 2026-12-24: "mostre apenas a rodada"). Toque
    abre o painel Batalha. Finalizar a ação fica no HUD, à direita do seu retrato; aqui só aparece
    (como ícone) quando o HUD está recolhido ou o retrato está fora da vista.
  -->
  <div class="hud pointer-events-auto flex max-w-full items-center gap-2 rounded-xl p-1.5 pl-3 shadow-lg" role="status" data-testid="battle-bar">
    <button
      type="button"
      class="flex min-w-0 items-center gap-2 text-left focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      :data-tip="turn ? `${turn}. Toque para ver a ordem dos turnos` : 'Ver a ordem dos turnos'"
      data-testid="battle-status"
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
    <!-- No celular, o botão com o nome fica embaixo do mapa (TableView): aqui, só no computador -->
    <button
      v-else-if="canEnd"
      type="button"
      class="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-bg text-on-accent shadow-md hover:bg-accent-bg-hover focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-60 max-sm:hidden"
      :aria-label="END_TURN.label"
      :data-tip="END_TURN.label"
      data-tip-end
      :disabled="busy"
      data-testid="bar-end-turn"
      @click="$emit('end-turn')"
    >
      <AppIcon :name="END_TURN.icon" :size="18" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { battleStatus, battleTurnLabel, END_TURN, myPendingRolls } from '@/domain/battle'
import type { BoardCombat, BoardToken } from '@/types/table.types'

const props = defineProps<{ combat: BoardCombat; tokens: BoardToken[]; canEnd: boolean; myId?: number; busy?: boolean }>()
defineEmits<{ open: []; 'end-turn': []; roll: [tokenIds: number[]] }>()

const status = computed(() => battleStatus(props.combat, props.tokens))
/** "Vez de Iris" (na dica). */
const turn = computed(() => battleTurnLabel(props.combat, props.tokens))
/** Minhas peças que ainda precisam rolar a iniciativa. */
const pending = computed(() => myPendingRolls(props.combat, props.tokens, props.myId))
</script>
