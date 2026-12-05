<template>
  <!-- Ficha da criatura do bestiário, na mesa (só o Mestre recebe): ataques rolam, Pulsos são marcados -->
  <div class="space-y-3 text-sm">
    <p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-fg-muted">
      <BaseBadge :tone="creature.kind === 'CHEFE' ? 'danger' : creature.kind === 'MINI_CHEFE' ? 'info' : 'neutral'">{{ KIND_INFO[creature.kind].short }}</BaseBadge>
      <span v-if="creature.defense !== null">Defesa <strong class="text-fg">{{ creature.defense }}</strong></span>
      <span v-if="creature.movement !== null">Movimento <strong class="text-fg">{{ creature.movement }}</strong></span>
      <span v-if="creature.spark !== null">Centelha <strong class="text-spark">{{ creature.spark }}</strong></span>
      <span v-if="creature.embers !== null">Brasa <strong class="text-ember">{{ creature.embers }}</strong></span>
    </p>

    <!-- Usos de Pulso neste combate -->
    <div v-if="token.pulses || token.emberPulses" class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span v-for="p in pulseRows" :key="p.label" class="flex items-center gap-1.5" :aria-label="`${p.label}: ${p.max - p.used} de ${p.max} restantes`">
        <span class="text-fg-muted">{{ p.label }}</span>
        <span v-for="n in p.max" :key="n" class="size-2.5 rounded-full border" :class="n <= p.max - p.used ? 'border-accent bg-accent' : 'border-line-strong'" />
      </span>
      <button
        v-if="(token.pulses?.used ?? 0) + (token.emberPulses?.used ?? 0) > 0"
        type="button"
        class="ml-auto flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-accent hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        title="Novo combate: recupera todos os Pulsos"
        @click="$emit('reset-pulses')"
      >
        <AppIcon name="refresh" :size="13" /> Recuperar
      </button>
    </div>

    <section v-if="creature.attacks.length">
      <h3 class="mb-1 text-xs font-semibold text-fg-muted uppercase">Ataques</h3>
      <ul class="space-y-1">
        <li v-for="(a, i) in creature.attacks" :key="i">
          <button
            type="button"
            class="flex w-full items-start gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-60"
            :disabled="busy"
            :title="formulaIn(a.damage) ? `Rolar o dano: ${formulaIn(a.damage)}` : 'Avisar no chat'"
            @click="$emit('attack', a)"
          >
            <AppIcon :name="formulaIn(a.damage) ? 'dice' : 'message'" :size="15" class="mt-0.5 shrink-0 text-accent" />
            <span class="min-w-0 flex-1">
              <strong class="text-fg">{{ a.name }}</strong>
              <span v-if="a.damage" class="text-fg-muted"> · Dano {{ a.damage }}</span>
              <span v-if="a.effect" class="block text-xs text-fg-muted">{{ a.effect }}</span>
            </span>
          </button>
        </li>
      </ul>
    </section>

    <section v-if="creature.abilities.length">
      <h3 class="mb-1 text-xs font-semibold text-fg-muted uppercase">Habilidades</h3>
      <ul class="space-y-1">
        <li v-for="(a, i) in creature.abilities" :key="i" class="flex items-start gap-2 rounded-md border border-line px-2 py-1.5">
          <span class="min-w-0 flex-1">
            <strong class="text-fg">{{ a.name }}</strong>
            <span class="text-xs text-fg-muted"> · {{ ABILITY_INFO[a.kind].one }}<template v-if="a.kind === 'CENTELHA'"> ({{ a.cost ?? 0 }})</template></span>
            <span v-if="a.effect" class="block text-xs text-fg-muted">{{ a.effect }}</span>
            <span v-if="a.upgrade" class="block text-xs text-ember">Aprimorar ({{ a.upgradeCost ?? 0 }} Brasa): {{ a.upgrade }}</span>
          </span>
          <BaseButton size="sm" :disabled="busy || !canUse(a)" :title="canUse(a) ? 'Usar' : 'Sem usos neste combate'" @click="$emit('ability', a)">Usar</BaseButton>
        </li>
      </ul>
    </section>

    <section v-if="creature.effects.length">
      <h3 class="mb-1 text-xs font-semibold text-fg-muted uppercase">Efeitos especiais</h3>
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
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseBadge from '@/components/ui/BaseBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { ABILITY_INFO, formulaIn, KIND_INFO } from '@/domain/bestiary'
import { renderMarkdown } from '@/utils/markdown'
import type { Creature, CreatureAbility, CreatureAttack } from '@/types/creature.types'
import type { BoardToken } from '@/types/table.types'

const props = defineProps<{ creature: Creature; token: BoardToken; busy: boolean }>()
defineEmits<{ attack: [attack: CreatureAttack]; ability: [ability: CreatureAbility]; 'reset-pulses': [] }>()

const notesHtml = computed(() => renderMarkdown(props.creature.notes))

const pulseRows = computed(() =>
  [
    { label: 'Pulso', ...props.token.pulses },
    { label: 'Pulso de Brasa', ...props.token.emberPulses },
  ].filter((p): p is { label: string; used: number; max: number } => typeof p.max === 'number'),
)

/** Habilidade de Pulso só com uso sobrando; as de Centelha sempre. */
function canUse(a: CreatureAbility): boolean {
  const uses = ABILITY_INFO[a.kind].uses
  const counter = uses ? props.token[uses] : null
  return !uses || (counter !== null && counter.used < counter.max)
}
</script>
