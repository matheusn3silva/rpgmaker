<template>
  <div class="space-y-6">
    <p class="text-sm text-fg-muted">
      Campos próprios do sistema <strong class="text-fg">{{ systemName }}</strong>. Na mesa, tocar num atributo ou numa perícia daqui rola o teste do
      sistema.
    </p>

    <section v-for="group in groups" :key="group.info.type">
      <SectionTitle>{{ group.info.group }}</SectionTitle>

      <div v-if="group.info.type === 'TEXTO'" class="space-y-3">
        <label v-for="field in group.fields" :key="field.id" class="block">
          <span class="mb-1 block text-sm font-semibold text-fg">{{ field.label }}</span>
          <textarea
            :value="textValue(values, field.id)"
            rows="2"
            :maxlength="SHEET_LIMITS.text"
            :class="[fieldClasses, 'w-full border-line']"
            @input="values[field.id] = ($event.target as HTMLTextAreaElement).value"
          />
        </label>
      </div>

      <div v-else-if="group.info.type === 'RECURSO'" class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div v-for="field in group.fields" :key="field.id" class="flex items-center gap-2 rounded-md border border-line bg-raised px-3 py-1.5">
          <span class="flex-1 truncate text-sm text-fg">{{ field.label }}</span>
          <input
            :value="resourceValue(values, field.id).current"
            type="number"
            min="0"
            :max="SHEET_LIMITS.number"
            :class="numberInput"
            :aria-label="`${field.label} atual`"
            @input="setResource(field.id, 'current', $event)"
          />
          <span class="text-sm text-fg-muted">/</span>
          <input
            :value="resourceValue(values, field.id).max"
            type="number"
            min="0"
            :max="SHEET_LIMITS.number"
            :class="numberInput"
            :aria-label="`${field.label} máximo`"
            @input="setResource(field.id, 'max', $event)"
          />
        </div>
      </div>

      <div v-else class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label v-for="field in group.fields" :key="field.id" class="flex items-center gap-3 rounded-md border border-line bg-raised px-3 py-1.5">
          <span class="flex-1 truncate text-sm text-fg">
            {{ field.label }}<span v-if="fieldAttributeLabel(fields, field)" class="text-fg-muted"> · {{ fieldAttributeLabel(fields, field) }}</span>
          </span>
          <input
            :value="numberValue(values, field.id)"
            type="number"
            :min="-SHEET_LIMITS.number"
            :max="SHEET_LIMITS.number"
            :class="numberInput"
            :aria-label="field.label"
            @input="setNumber(field.id, $event)"
          />
        </label>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import { fieldClasses } from '@/components/ui/field-classes'
import { fieldAttributeLabel, groupSheetFields, numberValue, resourceValue, SHEET_LIMITS, textValue } from '@/domain/system-sheet'
import type { SavedSheetField, SheetValues } from '@/types/system.types'

const values = defineModel<SheetValues>('values', { required: true })
const props = defineProps<{ fields: SavedSheetField[]; systemName: string }>()

const groups = computed(() => groupSheetFields(props.fields))

const numberInput =
  'w-16 rounded-md border border-line bg-surface px-2 py-1 text-center text-base text-fg focus:border-accent focus:ring-2 focus:ring-accent/25 focus:outline-none sm:text-sm'

const read = (event: Event) => Math.trunc(Number((event.target as HTMLInputElement).value) || 0)

function setNumber(id: string, event: Event) {
  values.value[id] = read(event)
}

/** Mudar o máximo mantém o atual (o payload limita ao novo máximo); recurso novo começa cheio. */
function setResource(id: string, part: 'current' | 'max', event: Event) {
  const before = values.value[id]
  const hasValue = !!before && typeof before === 'object'
  const resource = hasValue ? { ...before } : { current: 0, max: 0 }
  const n = Math.max(0, read(event))
  if (part === 'max' && !hasValue) resource.current = n
  resource[part] = n
  values.value[id] = resource
}
</script>
