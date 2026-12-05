<template>
  <div class="space-y-5">
    <p class="text-sm text-fg-muted">Campos próprios do sistema <strong class="text-fg">{{ systemName }}</strong>.</p>
    <section v-for="group in groups" :key="group.info.type">
      <SectionTitle>{{ group.info.group }}</SectionTitle>
      <div v-if="group.info.type === 'TEXTO'" class="space-y-3">
        <InfoField v-for="field in group.fields" :key="field.id" :label="field.label" :value="textValue(values, field.id) || null" />
      </div>
      <dl v-else class="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div v-for="field in group.fields" :key="field.id" class="flex items-center justify-between gap-2 rounded-md border border-line bg-raised px-3 py-1.5">
          <dt class="truncate text-sm text-fg">{{ field.label }}</dt>
          <dd class="font-semibold text-fg tabular-nums">{{ displayValue(field, values) }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import InfoField from './InfoField.vue'
import { displayValue, groupSheetFields, textValue } from '@/domain/system-sheet'
import type { SavedSheetField, SheetValues } from '@/types/system.types'

const props = defineProps<{ fields: SavedSheetField[]; values: SheetValues; systemName: string }>()
const groups = computed(() => groupSheetFields(props.fields))
</script>
