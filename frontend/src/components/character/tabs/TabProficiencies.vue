<template>
  <div v-if="groups.length" class="space-y-6">
    <section v-for="group in groups" :key="group.category">
      <SectionTitle>{{ group.label }}</SectionTitle>
      <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <li
          v-for="item in group.items"
          :key="item.proficiencyId"
          class="flex items-center justify-between gap-2 rounded-lg border border-line bg-raised px-3 py-2"
        >
          <span class="text-sm text-fg">{{ item.proficiency.name }}</span>
          <span class="text-sm font-bold text-accent">{{ item.value }}</span>
        </li>
      </ul>
    </section>
  </div>
  <StateMessage v-else icon="dice">Nenhuma perícia com pontos.</StateMessage>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import { groupByCategory } from '@/domain/labels'
import type { CharacterProficiency } from '@/types/character.types'

const props = defineProps<{ proficiencies: CharacterProficiency[] }>()

/** Só as perícias com pontos, agrupadas na ordem oficial das categorias. */
const groups = computed(() =>
  groupByCategory(
    props.proficiencies.filter((p) => p.value > 0),
    (p) => p.proficiency.category,
  ),
)
</script>
