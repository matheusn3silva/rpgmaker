<template>
  <!--
    Ficha da criatura do bestiário, na mesa (só o Mestre recebe), igual às do sistema: Defesas,
    Movimento, Valor de Acerto, ataques (rolam), Habilidades de Pulso (gastam os usos), efeitos
    especiais e, no Chefão, as Notas do Mestre.
  -->
  <div class="space-y-3 text-sm">
    <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-fg-muted">
      <BaseBadge :tone="creature.kind === 'CHEFE' ? 'danger' : creature.kind === 'MINI_CHEFE' ? 'info' : 'neutral'">{{ KIND_INFO[creature.kind].short }}</BaseBadge>
    </p>

    <PulseCombatView
      :sheet="creature"
      :token="token"
      :busy="busy"
      @attack="(a) => $emit('attack', a)"
      @ability="(a, upgrade) => $emit('ability', a, upgrade)"
      @reset-pulses="$emit('reset-pulses')"
    />

    <section v-if="creature.effects.length">
      <h3 class="vtt-label mb-1.5">Efeitos especiais</h3>
      <ul class="space-y-0.5 text-xs text-fg-muted">
        <li v-for="e in creature.effects" :key="e.name"><strong class="text-fg">{{ e.name }}</strong> — {{ e.text }}</li>
      </ul>
    </section>

    <details v-if="creature.notes" class="rounded-lg border border-line bg-raised">
      <summary class="cursor-pointer px-3 py-1.5 font-semibold text-fg-muted hover:text-fg">Notas do Mestre</summary>
      <div class="prose-rpg prose-compact max-h-48 overflow-y-auto px-3 pb-2 break-words" v-html="notesHtml" />
    </details>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import { KIND_INFO } from '@/domain/bestiary'
import { renderMarkdown } from '@/utils/markdown'
import type { Creature, CreatureAbility, CreatureAttack } from '@/types/creature.types'
import type { BoardToken } from '@/types/table.types'
import PulseCombatView from './PulseCombatView.vue'

const props = defineProps<{ creature: Creature; token: BoardToken; busy: boolean }>()
defineEmits<{ attack: [attack: CreatureAttack]; ability: [ability: CreatureAbility, upgrade: boolean]; 'reset-pulses': [] }>()

const notesHtml = computed(() => renderMarkdown(props.creature.notes))
</script>
