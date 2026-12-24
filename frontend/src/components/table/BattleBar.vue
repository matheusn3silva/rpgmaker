<template>
  <!--
    Batalha: só a rodada (ou a rolagem da iniciativa), sempre à vista; de quem é a vez fica na dica
    e no destaque do HUD de Vida, que segue a ordem da fila (pedidos do autor em 2026-12-24: "mostre
    apenas a rodada"; o painel Batalha saiu). Para o Mestre, tocar na rodada abre o menu da batalha
    (Passar rodada ou Definir a ordem agora, e Finalizar batalha). Finalizar a ação fica no HUD, à
    direita do seu retrato; aqui só aparece (como ícone) quando o HUD está recolhido ou o retrato
    está fora da vista.
  -->
  <div ref="root" class="hud pointer-events-auto relative flex max-w-full items-center gap-2 rounded-xl p-1.5 pl-3 shadow-lg" role="status" data-testid="battle-bar">
    <button
      v-if="isMaster"
      type="button"
      class="flex min-w-0 items-center gap-2 text-left focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
      :data-tip="menuOpen ? undefined : turn ? `${turn}. Toque para as opções da batalha` : 'Opções da batalha'"
      aria-haspopup="menu"
      :aria-expanded="menuOpen"
      data-testid="battle-status"
      @click="menuOpen = !menuOpen"
    >
      <AppIcon name="swords" :size="18" class="hud-accent shrink-0" />
      <span class="hud-text truncate text-sm font-semibold">{{ status }}</span>
      <AppIcon :name="menuOpen ? 'chevron-up' : 'chevron-down'" :size="14" class="hud-muted shrink-0" />
    </button>
    <span v-else class="flex min-w-0 items-center gap-2" :data-tip="turn ?? undefined" data-testid="battle-status">
      <AppIcon name="swords" :size="18" class="hud-accent shrink-0" />
      <span class="hud-text truncate text-sm font-semibold">{{ status }}</span>
    </span>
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

    <!-- Menu da batalha (Mestre) -->
    <div
      v-if="isMaster && menuOpen"
      class="hud absolute top-full right-0 z-50 mt-2 w-60 rounded-xl p-1.5 shadow-2xl"
      role="menu"
      aria-label="Opções da batalha"
      data-testid="battle-menu"
      @keydown.esc="menuOpen = false"
    >
      <button
        v-if="combat.rolling"
        type="button"
        role="menuitem"
        :class="ITEM"
        :disabled="busy"
        data-testid="battle-finish-initiative"
        @click="choose('finish')"
      >
        <AppIcon name="dice" :size="18" class="hud-accent shrink-0" />
        <span class="min-w-0">
          <span class="hud-text block">Definir a ordem agora</span>
          <span class="hud-muted block text-xs font-normal">O servidor rola por quem falta</span>
        </span>
      </button>
      <button v-else type="button" role="menuitem" :class="ITEM" :disabled="busy" data-testid="battle-next-round" @click="choose('next-round')">
        <AppIcon name="chevron-right" :size="18" class="hud-accent shrink-0" />
        <span class="min-w-0">
          <span class="hud-text block">Passar rodada</span>
          <span class="hud-muted block text-xs font-normal">Quem ainda não agiu fica para a próxima</span>
        </span>
      </button>
      <button type="button" role="menuitem" :class="ITEM" :disabled="busy" data-testid="battle-end" @click="choose('end-battle')">
        <AppIcon name="x" :size="18" class="shrink-0 text-danger" />
        <span class="text-danger">Finalizar batalha</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { battleStatus, battleTurnLabel, END_TURN, myPendingRolls } from '@/domain/battle'
import type { BoardCombat, BoardToken } from '@/types/table.types'

const props = defineProps<{ combat: BoardCombat; tokens: BoardToken[]; canEnd: boolean; isMaster?: boolean; myId?: number; busy?: boolean }>()
const emit = defineEmits<{
  'end-turn': []
  roll: [tokenIds: number[]]
  /** (Mestre) Não esperar mais ninguém: o servidor rola pelo resto. */
  finish: []
  'next-round': []
  'end-battle': []
}>()

const ITEM =
  'hud-btn flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm font-semibold transition-colors disabled:opacity-50 ' +
  'focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none'

const status = computed(() => battleStatus(props.combat, props.tokens))
/** "Vez de Iris" (na dica). */
const turn = computed(() => battleTurnLabel(props.combat, props.tokens))
/** Minhas peças que ainda precisam rolar a iniciativa. */
const pending = computed(() => myPendingRolls(props.combat, props.tokens, props.myId))

// ── Menu da batalha (Mestre): fecha ao escolher, ao tocar fora ou com Esc ──
const menuOpen = ref(false)
const rootEl = useTemplateRef<HTMLElement>('root')

function choose(action: 'finish' | 'next-round' | 'end-battle') {
  menuOpen.value = false
  if (action === 'finish') emit('finish')
  else if (action === 'next-round') emit('next-round')
  else emit('end-battle')
}

function onOutside(event: PointerEvent) {
  if (!rootEl.value?.contains(event.target as Node)) menuOpen.value = false
}
watch(menuOpen, (isOpen) => {
  if (isOpen) document.addEventListener('pointerdown', onOutside)
  else document.removeEventListener('pointerdown', onOutside)
})
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutside))
</script>
