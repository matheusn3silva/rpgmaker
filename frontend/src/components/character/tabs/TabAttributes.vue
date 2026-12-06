<template>
  <div v-if="character.attributes" class="space-y-5">
    <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <AttributeBar
        v-for="attr in ATTRIBUTES"
        :key="attr.key"
        :label="attr.label"
        :abbr="attr.abbr"
        :value="character.attributes[attr.key]"
        :class="isPrimary(attr.key) && 'ring-1 ring-accent/50'"
      />
    </div>
    <!-- Combate corpo a corpo: sai de FOR + TAM -->
    <dl class="grid grid-cols-2 gap-2.5">
      <div class="rounded-lg bg-raised px-3 py-2">
        <dt class="text-xs text-fg-muted">Dano Extra</dt>
        <dd class="font-display text-lg font-bold text-fg">{{ damageBonusLabel(combat.damageBonus) }}</dd>
      </div>
      <div class="rounded-lg bg-raised px-3 py-2">
        <dt class="text-xs text-fg-muted">Corpo</dt>
        <dd class="font-display text-lg font-bold text-fg">{{ combat.build }}</dd>
      </div>
    </dl>
  </div>
  <StateMessage v-else>Nenhum atributo registrado.</StateMessage>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { damageBonus, damageBonusLabel } from '@/domain/derived-stats'
import { ATTRIBUTES } from '@/domain/labels'
import { ARCHETYPE_PRIMARY_ATTRIBUTE } from '@/utils/spark'
import type { Character, CharacterAttributes } from '@/types/character.types'
import AttributeBar from './AttributeBar.vue'

const props = defineProps<{ character: Character }>()

const combat = computed(() => damageBonus(props.character.attributes ?? { strength: 0, size: 0 }))

/** Destaca os atributos que formam a Centelha do arquétipo (atributo principal + Poder). */
function isPrimary(key: keyof CharacterAttributes) {
  const archetype = props.character.archetype
  return key === 'power' || (!!archetype && key === ARCHETYPE_PRIMARY_ATTRIBUTE[archetype])
}
</script>
