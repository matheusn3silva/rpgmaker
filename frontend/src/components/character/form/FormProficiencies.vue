<template>
  <div class="space-y-6">
    <p class="flex items-center justify-between gap-2 text-xs text-fg-faint">
      <span>Distribua os pontos conforme a ficha. Máximo recomendado: {{ RECOMMENDED_PROFICIENCY_MAX }} por perícia.</span>
      <span class="shrink-0">Total: <strong class="text-accent">{{ total }}</strong></span>
    </p>

    <section v-for="group in groups" :key="group.category">
      <SectionTitle>{{ group.label }}</SectionTitle>
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label
          v-for="prof in group.items"
          :key="prof.id"
          class="flex items-center gap-3 rounded-md border bg-raised px-3 py-1.5 transition-colors"
          :class="isAboveRecommended(prof.id) ? 'border-accent/60' : 'border-line'"
        >
          <span class="flex-1 truncate text-sm text-fg">{{ prof.name }}</span>
          <input
            :value="values[prof.id] ?? 0"
            type="number"
            min="0"
            :max="99"
            class="w-16 rounded-md border border-line bg-surface px-2 py-1 text-center text-base sm:text-sm text-fg
                   focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
            :aria-label="prof.name"
            @input="update(prof.id, $event)"
          />
        </label>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import { RECOMMENDED_PROFICIENCY_MAX } from '@/domain/character-form'
import { groupByCategory } from '@/domain/labels'
import type { Proficiency } from '@/types/character.types'

const values = defineModel<Record<number, number>>('values', { required: true })
const props = defineProps<{ proficiencies: Proficiency[] }>()

const groups = computed(() => groupByCategory(props.proficiencies, (p) => p.category))
const total = computed(() => Object.values(values.value).reduce((sum, v) => sum + (Number(v) || 0), 0))

function isAboveRecommended(id: number) {
  return (values.value[id] ?? 0) > RECOMMENDED_PROFICIENCY_MAX
}

function update(id: number, event: Event) {
  values.value[id] = Number((event.target as HTMLInputElement).value) || 0
}
</script>
