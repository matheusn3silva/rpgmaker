<template>
  <!-- Ataques da ficha (como nos PDFs): nome, Acerto (opcional), dano (se for uma fórmula, rola na mesa) e efeito -->
  <div class="space-y-3">
    <p v-if="!attacks.length" class="text-sm text-fg-muted">Nenhum ataque ainda.</p>
    <div v-for="(attack, i) in attacks" :key="i" class="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-[1fr_6rem_8rem_auto]">
      <BaseInput v-model="attack.name" :label="`Ataque ${i + 1}`" :maxlength="COMBAT_LIMITS.attackName" placeholder="Ex.: Mordida" />
      <BaseInput
        :model-value="attack.hit ?? ''"
        type="number"
        label="Acerto"
        nullable
        :min="0"
        :max="COMBAT_LIMITS.maxStat"
        :placeholder="hitValue === null ? 'Padrão' : String(hitValue)"
        :title="COMBAT_HINTS.hitValue"
        data-testid="attack-hit"
        @update:model-value="(v) => (attack.hit = statInput(v))"
      />
      <BaseInput v-model="attack.damage" label="Dano" :maxlength="COMBAT_LIMITS.attackDamage" placeholder="1d6+2" />
      <button
        type="button"
        class="self-end justify-self-end rounded-md p-2 text-fg-muted hover:bg-danger-soft hover:text-danger focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none sm:mb-0.5"
        :aria-label="`Tirar o ataque ${attack.name || i + 1}`"
        @click="attacks.splice(i, 1)"
      >
        <AppIcon name="trash" :size="17" />
      </button>
      <BaseInput
        v-model="attack.effect"
        class="sm:col-span-4"
        label="Efeito"
        :maxlength="COMBAT_LIMITS.attackEffect"
        placeholder="Ex.: Sangramento: 1 dano por turno"
      />
    </div>
    <BaseButton v-if="attacks.length < COMBAT_LIMITS.attacks" variant="secondary" size="sm" @click="attacks.push(newAttack())">
      <AppIcon name="plus" :size="15" /> Adicionar ataque
    </BaseButton>
  </div>
</template>

<script setup lang="ts">
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import { COMBAT_HINTS, COMBAT_LIMITS, newAttack, statInput } from '@/domain/combat-sheet'
import type { CombatAttack } from '@/types/creature.types'

/** `hitValue`: o Valor de Acerto da ficha, mostrado no campo vazio (o ataque usa ele). */
withDefaults(defineProps<{ hitValue?: number | null }>(), { hitValue: null })
const attacks = defineModel<CombatAttack[]>({ required: true })
</script>
