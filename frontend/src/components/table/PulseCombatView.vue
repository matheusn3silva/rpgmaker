<template>
  <!--
    Parte de combate das fichas do RPG Maker na mesa (criaturas e NPCs; PDFs de 2026-12-24):
    Defesas (com o dano que tiram), Movimento, Valor de Acerto, os usos de Pulso, os ataques (rolam
    o dano) e as Habilidades de Pulso (Usar gasta o custo; Aprimorar gasta também Pulso de Brasa).
  -->
  <div class="space-y-3 text-sm">
    <p v-if="numbers.length" class="flex flex-wrap gap-x-3 gap-y-1 text-fg-muted" data-testid="combat-numbers">
      <span v-for="n in numbers" :key="n.label" :title="n.title">
        {{ n.label }} <strong class="text-fg tabular-nums">{{ n.value }}</strong
        ><span v-if="n.less" class="text-xs"> (−{{ n.less }} de dano)</span>
      </span>
    </p>

    <!-- Usos de Pulso neste combate -->
    <div v-if="token && (token.pulses || token.emberPulses)" class="flex flex-wrap items-center gap-x-4 gap-y-1" data-testid="combat-pulses">
      <span v-for="p in pulseRows" :key="p.label" class="flex items-center gap-1.5" :aria-label="`${p.label}: ${p.max - p.used} de ${p.max} restantes`">
        <span class="text-fg-muted">{{ p.label }}</span>
        <span v-for="n in p.max" :key="n" class="size-2.5 rounded-full border" :class="n <= p.max - p.used ? p.dot : 'border-line-strong'" />
      </span>
      <button
        v-if="rollable && (token.pulses?.used ?? 0) + (token.emberPulses?.used ?? 0) > 0"
        type="button"
        class="ml-auto flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-accent hover:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        title="Novo combate: recupera todos os Pulsos"
        @click="$emit('reset-pulses')"
      >
        <AppIcon name="refresh" :size="13" /> Recuperar
      </button>
    </div>

    <section v-if="sheet.attacks.length">
      <h3 class="vtt-label mb-1.5">Ataques</h3>
      <ul class="space-y-1">
        <li v-for="(a, i) in sheet.attacks" :key="i">
          <component
            :is="rollable ? 'button' : 'div'"
            :type="rollable ? 'button' : undefined"
            class="vtt-tile flex w-full items-start gap-2 px-2.5 py-1.5 text-left disabled:opacity-60"
            :disabled="rollable ? busy : undefined"
            :title="rollable ? (formulaIn(a.damage) ? `Rolar o dano: ${formulaIn(a.damage)}` : 'Avisar no chat') : undefined"
            data-testid="combat-attack"
            @click="rollable && $emit('attack', { ...a, hit: hitOf(a.hit, sheet.hitValue) })"
          >
            <AppIcon v-if="rollable" :name="formulaIn(a.damage) ? 'dice' : 'message'" :size="15" class="mt-0.5 shrink-0 text-accent" />
            <span class="min-w-0 flex-1">
              <strong class="text-fg">{{ a.name }}</strong>
              <span v-if="hitOf(a.hit, sheet.hitValue) !== null" class="text-fg-muted"> · Acerto {{ hitOf(a.hit, sheet.hitValue) }}</span>
              <span v-if="a.damage" class="text-fg-muted"> · Dano {{ a.damage }}</span>
              <span v-if="a.effect" class="block text-xs text-fg-muted">{{ a.effect }}</span>
            </span>
          </component>
        </li>
      </ul>
    </section>

    <section v-if="sheet.abilities.length">
      <h3 class="vtt-label mb-1.5">{{ sheet.abilities.length === 1 ? 'Habilidade de Pulso' : 'Habilidades de Pulso' }}</h3>
      <ul class="space-y-1">
        <li v-for="(a, i) in sheet.abilities" :key="i" class="vtt-card space-y-1 px-2.5 py-1.5" data-testid="combat-ability">
          <div class="flex items-start gap-2">
            <span class="min-w-0 flex-1">
              <strong class="text-fg">{{ a.name }}</strong>
              <span class="text-xs text-fg-muted">
                <template v-if="a.hit !== null"> · Acerto {{ a.hit }}</template> · Custo: {{ pulsesLabel(a.cost) }}</span
              >
              <span v-if="a.effect" class="block text-xs whitespace-pre-line text-fg-muted">{{ a.effect }}</span>
            </span>
            <BaseButton
              v-if="rollable"
              size="sm"
              :disabled="busy || !!problem(a, false)"
              :title="problem(a, false) ?? `Usar (${pulsesLabel(a.cost)})`"
              @click="$emit('ability', a, false)"
              >Usar</BaseButton
            >
          </div>
          <div v-if="a.upgrade" class="flex items-start gap-2 border-t border-line pt-1">
            <span class="min-w-0 flex-1 text-xs text-ember">
              <strong>Aprimoramento com Pulso de Brasa</strong> (Custo: {{ emberPulsesLabel(a.upgradeCost) }}): {{ a.upgrade }}
            </span>
            <BaseButton
              v-if="rollable"
              size="sm"
              variant="secondary"
              :disabled="busy || !!problem(a, true)"
              :title="problem(a, true) ?? `Usar aprimorada (${pulsesLabel(a.cost)} + ${emberPulsesLabel(a.upgradeCost)})`"
              data-testid="combat-ability-upgrade"
              @click="$emit('ability', a, true)"
              >Aprimorar</BaseButton
            >
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { formulaIn } from '@/domain/bestiary'
import { defenseReduction, emberPulsesLabel, hitOf, pulsesLabel, pulseUseProblem } from '@/domain/combat-sheet'
import type { CombatAttack, PulseAbility } from '@/types/creature.types'
import type { BoardToken } from '@/types/table.types'

const props = withDefaults(
  defineProps<{
    sheet: {
      physicalDefense: number | null
      supernaturalDefense: number | null
      movement?: number | null
      hitValue: number | null
      attacks: CombatAttack[]
      abilities: PulseAbility[]
    }
    /** A peça: os usos de Pulso deste combate. */
    token?: BoardToken | null
    busy?: boolean
    /** Na mesa: ataques rolam e habilidades são usadas. */
    rollable?: boolean
  }>(),
  { token: null, busy: false, rollable: true },
)
defineEmits<{
  /** O ataque com o Acerto que vale (o próprio ou o Valor de Acerto). */
  attack: [attack: CombatAttack]
  ability: [ability: PulseAbility, upgrade: boolean]
  'reset-pulses': []
}>()

const numbers = computed(() =>
  [
    { label: 'Def. Física', title: 'Defesa Física: reduz dano físico e mundano', value: props.sheet.physicalDefense, less: defenseReduction(props.sheet.physicalDefense) },
    {
      label: 'Def. Sobrenatural',
      title: 'Defesa Sobrenatural: reduz dano mágico, sombrio e elemental',
      value: props.sheet.supernaturalDefense,
      less: defenseReduction(props.sheet.supernaturalDefense),
    },
    { label: 'Movimento', title: undefined, value: props.sheet.movement ?? null, less: 0 },
    { label: 'Acerto', title: 'Valor de Acerto: o padrão dos ataques e habilidades', value: props.sheet.hitValue, less: 0 },
  ].filter((n) => n.value !== null),
)

const pulseRows = computed(() =>
  [
    { label: 'Pulso', dot: 'border-accent bg-accent', ...props.token?.pulses },
    { label: 'Pulso de Brasa', dot: 'border-ember bg-ember', ...props.token?.emberPulses },
  ].filter((p): p is { label: string; dot: string; used: number; max: number } => typeof p.max === 'number'),
)

/** Por que não dá para usar agora (faltam Pulsos ou Pulsos de Brasa), ou `null`. */
function problem(a: PulseAbility, upgrade: boolean): string | null {
  return pulseUseProblem(a, { pulses: props.token?.pulses ?? null, emberPulses: props.token?.emberPulses ?? null }, upgrade)
}
</script>
