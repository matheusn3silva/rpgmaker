<template>
  <div>
    <div class="flex gap-1 mb-3 border-b border-slate-700 pb-2 overflow-x-auto">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        @click="activeTab = tab.key"
        class="px-2 py-1 text-xs rounded whitespace-nowrap"
        :class="activeTab === tab.key ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'"
      >
        {{ tab.label }}
      </button>
    </div>

    <TabGeneralData v-if="activeTab === 'general'" :character="character" />
    <TabAttributes v-else-if="activeTab === 'attributes'" :character="character" />
    <TabProficiencies v-else-if="activeTab === 'proficiencies'" :proficiencies="character.proficiencies" />
    <TabSkills
      v-else-if="activeTab === 'skills'"
      :character-id="character.id"
      :class-id="character.classId"
      :character-skills="character.skills"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { Character } from '@/types/character.types'
import TabGeneralData from '../character/tabs/TabGeneralData.vue'
import TabAttributes from '../character/tabs/TabAttributes.vue'
import TabProficiencies from '../character/tabs/TabProficiencies.vue'
import TabSkills from '../character/tabs/TabSkills.vue'

defineProps<{ character: Character }>()

const tabs = [
  { key: 'general', label: 'Geral' },
  { key: 'attributes', label: 'Atributos' },
  { key: 'proficiencies', label: 'Perícias' },
  { key: 'skills', label: 'Habilidades' }
]

const activeTab = ref('general')
</script>