<template>
  <div class="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
    <InfoField label="Idade" :value="character.age ? `${character.age} anos` : null" />
    <InfoField label="Ocupação" :value="character.occupation" />
    <InfoField label="Personalidade" :value="character.personality" />
    <InfoField label="Altura" :value="character.height ? `${formatNumber(character.height)} m` : null" />
    <InfoField label="Peso" :value="character.weight ? `${formatNumber(character.weight)} kg` : null" />
    <InfoField label="Moedas" :value="`${character.coins ?? 0} Luminar`" />
  </div>
</template>

<script setup lang="ts">
import type { Character } from '@/types/character.types'
import InfoField from './InfoField.vue'

defineProps<{ character: Character }>()

const formatNumber = (n: number) => n.toLocaleString('pt-BR')
</script>
