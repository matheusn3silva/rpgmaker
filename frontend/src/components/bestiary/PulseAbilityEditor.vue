<template>
  <!--
    Habilidades de Pulso (como nos PDFs): nome, Acerto (só se ataca alguém), custo em Pulso
    (Chefão e NPC Importante), efeito e, com Pulso de Brasa, o aprimoramento opcional.
  -->
  <div class="space-y-3">
    <p v-if="!abilities.length" class="text-sm text-fg-muted">Nenhuma ainda.</p>
    <div v-for="(ability, i) in abilities" :key="i" class="space-y-2 rounded-lg border border-line p-3" data-testid="pulse-ability">
      <div class="flex items-end gap-2">
        <BaseInput v-model="ability.name" class="flex-1" :label="`Habilidade ${i + 1}`" :maxlength="COMBAT_LIMITS.abilityName" placeholder="Nome da habilidade" />
        <BaseInput
          :model-value="ability.hit ?? ''"
          class="w-24"
          type="number"
          label="Acerto"
          nullable
          :min="0"
          :max="COMBAT_LIMITS.maxStat"
          :placeholder="hitValue === null ? '—' : String(hitValue)"
          :title="COMBAT_HINTS.pulseHit"
          data-testid="ability-hit"
          @update:model-value="(v) => (ability.hit = statInput(v))"
        />
        <BaseSelect
          v-if="rules.costs"
          :model-value="ability.cost"
          class="w-32"
          label="Custo"
          :options="costOptions(rules.pulses, pulsesLabel)"
          data-testid="ability-cost"
          @update:model-value="(v) => (ability.cost = Number(v))"
        />
        <button
          type="button"
          class="mb-0.5 rounded-md p-2 text-fg-muted hover:bg-danger-soft hover:text-danger focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
          :aria-label="`Tirar a habilidade ${ability.name || i + 1}`"
          @click="abilities.splice(i, 1)"
        >
          <AppIcon name="trash" :size="17" />
        </button>
      </div>
      <BaseTextarea v-model="ability.effect" label="Efeito" :rows="2" :maxlength="COMBAT_LIMITS.abilityEffect" placeholder="Ex.: 2d6 de fogo em quem estiver a 2 casas" />
      <!-- Pulso de Brasa: não é uma habilidade separada, é o reforço desta -->
      <div v-if="rules.emberPulses > 0" class="grid gap-2 rounded-md border border-ember/40 p-2 sm:grid-cols-[9rem_1fr]" data-testid="ability-upgrade">
        <BaseSelect
          :model-value="Math.max(ability.upgradeCost, 1)"
          label="Custo"
          :options="costOptions(rules.emberPulses, emberPulsesLabel)"
          @update:model-value="(v) => (ability.upgradeCost = Number(v))"
        />
        <BaseInput
          v-model="ability.upgrade"
          label="Aprimoramento com Pulso de Brasa (opcional)"
          :maxlength="COMBAT_LIMITS.abilityEffect"
          placeholder="Efeito aprimorado"
          @update:model-value="(v) => v && !ability.upgradeCost && (ability.upgradeCost = 1)"
        />
      </div>
    </div>
    <BaseButton v-if="abilities.length < rules.max" variant="secondary" size="sm" @click="abilities.push(newPulseAbility())">
      <AppIcon name="plus" :size="15" /> Adicionar habilidade
    </BaseButton>
    <p v-else-if="rules.max" class="text-xs text-fg-muted">Esta ficha tem até {{ rules.max }} {{ rules.max === 1 ? 'habilidade' : 'habilidades' }} de Pulso.</p>
  </div>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import { COMBAT_HINTS, COMBAT_LIMITS, emberPulsesLabel, newPulseAbility, pulsesLabel, statInput, type PulseRules } from '@/domain/combat-sheet'
import type { PulseAbility } from '@/types/creature.types'

/** `rules`: quantas cabem, Pulsos, Pulsos de Brasa e se o custo é escolhido; `hitValue`: o Valor de Acerto da ficha. */
withDefaults(defineProps<{ rules: PulseRules; hitValue?: number | null }>(), { hitValue: null })
const abilities = defineModel<PulseAbility[]>({ required: true })

const costOptions = (max: number, label: (n: number) => string) => Array.from({ length: Math.max(max, 1) }, (_, i) => ({ value: i + 1, label: label(i + 1) }))
</script>
