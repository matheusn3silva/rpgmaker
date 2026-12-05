<template>
  <!-- Habilidades de um tipo (Pulso, Pulso de Brasa ou Centelha); a lista inteira fica num array só -->
  <div class="space-y-3">
    <p v-if="!rows.length" class="text-sm text-fg-muted">Nenhuma ainda.</p>
    <div v-for="({ ability, index }, n) in rows" :key="index" class="space-y-2 rounded-lg border border-line p-3">
      <div class="flex items-end gap-2">
        <BaseInput v-model="ability.name" class="flex-1" :label="`Habilidade ${n + 1}`" :maxlength="SHEET_LIMITS.abilityName" placeholder="Nome da habilidade" />
        <BaseInput
          v-if="kind === 'CENTELHA'"
          :model-value="ability.cost ?? 0"
          class="w-24"
          type="number"
          label="Centelha"
          :min="0"
          :max="SHEET_LIMITS.abilityCost"
          @update:model-value="(v) => (ability.cost = cost(v))"
        />
        <button
          type="button"
          class="mb-0.5 rounded-md p-2 text-fg-muted hover:bg-danger-soft hover:text-danger focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
          :aria-label="`Tirar a habilidade ${ability.name || n + 1}`"
          @click="abilities.splice(index, 1)"
        >
          <AppIcon name="trash" :size="17" />
        </button>
      </div>
      <BaseTextarea v-model="ability.effect" label="Efeito" :rows="2" :maxlength="SHEET_LIMITS.abilityEffect" placeholder="Ex.: 2d6 de fogo em quem estiver a 2 casas" />
      <div v-if="kind === 'CENTELHA'" class="grid grid-cols-[6rem_1fr] gap-2">
        <BaseInput
          :model-value="ability.upgradeCost ?? 0"
          type="number"
          label="Brasa"
          :min="0"
          :max="SHEET_LIMITS.abilityCost"
          @update:model-value="(v) => (ability.upgradeCost = cost(v))"
        />
        <BaseInput :model-value="ability.upgrade ?? ''" label="Aprimoramento com Brasa" :maxlength="SHEET_LIMITS.abilityEffect" placeholder="Efeito aprimorado (opcional)" @update:model-value="(v) => (ability.upgrade = String(v))" />
      </div>
    </div>
    <BaseButton v-if="canAdd" variant="secondary" size="sm" @click="abilities.push(newAbility(kind))">
      <AppIcon name="plus" :size="15" /> Adicionar habilidade
    </BaseButton>
    <p v-else-if="limit" class="text-xs text-fg-muted">Este tipo tem até {{ limit }} {{ limit === 1 ? 'habilidade' : 'habilidades' }} assim.</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import { canAddAbility, KIND_RULES, newAbility, SHEET_LIMITS } from '@/domain/bestiary'
import type { AbilityKind, CreatureAbility, CreatureKind } from '@/types/creature.types'

const props = defineProps<{ kind: AbilityKind; creatureKind: CreatureKind }>()
const abilities = defineModel<CreatureAbility[]>({ required: true })

/** As deste tipo, com a posição na lista inteira (para editar e tirar). */
const rows = computed(() => abilities.value.map((ability, index) => ({ ability, index })).filter((r) => r.ability.kind === props.kind))
const limit = computed(() => KIND_RULES[props.creatureKind].abilities[props.kind] ?? 0)
const canAdd = computed(() => canAddAbility({ kind: props.creatureKind, abilities: abilities.value }, props.kind))

const cost = (value: string | number) => Math.min(Math.max(Math.round(Number(value)) || 0, 0), SHEET_LIMITS.abilityCost)
</script>
