<template>
  <div v-if="character.attributes" class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
    <AttributeBar
      v-for="attr in ATTRIBUTES"
      :key="attr.key"
      :label="attr.label"
      :abbr="attr.abbr"
      :value="character.attributes[attr.key]"
      :class="isPrimary(attr.key) && 'ring-1 ring-accent/50'"
    />
  </div>
  <StateMessage v-else>Nenhum atributo registrado.</StateMessage>
</template>

<script setup lang="ts">
import StateMessage from '@/components/ui/StateMessage.vue'
import { ATTRIBUTES } from '@/domain/labels'
import { ARCHETYPE_PRIMARY_ATTRIBUTE } from '@/utils/spark'
import type { Character, CharacterAttributes } from '@/types/character.types'
import AttributeBar from './AttributeBar.vue'

const props = defineProps<{ character: Character }>()

/** Destaca os atributos que formam a Centelha do arquétipo (atributo principal + Poder). */
function isPrimary(key: keyof CharacterAttributes) {
  return key === 'power' || key === ARCHETYPE_PRIMARY_ATTRIBUTE[props.character.archetype]
}
</script>
