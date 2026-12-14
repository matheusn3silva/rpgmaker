<template>
  <div class="space-y-5">
    <p class="text-sm text-fg-muted">Campos próprios do sistema <strong class="text-fg">{{ systemName }}</strong>.</p>
    <section v-for="section in sections" :key="section.key">
      <SectionTitle v-if="section.title">{{ section.title }}</SectionTitle>
      <dl class="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <template v-for="field in section.fields" :key="field.id">
          <!-- Texto ocupa a linha toda -->
          <InfoField v-if="field.type === 'TEXTO'" class="col-span-full" :label="field.label" :value="textValue(values, field.id) || null" />
          <SheetListRows v-else-if="field.type === 'LISTA'" class="col-span-full" :field="field" :values="values" :context="context" />
          <div v-else class="flex items-center justify-between gap-2 rounded-md border border-line bg-raised px-3 py-1.5">
            <dt class="truncate text-sm text-fg">{{ field.label }}</dt>
            <dd class="font-semibold text-fg tabular-nums" :title="field.formula">{{ displayValue(field, values, context) }}</dd>
          </div>
        </template>
      </dl>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import InfoField from './InfoField.vue'
import SheetListRows from '@/components/system/SheetListRows.vue'
import { displayValue, sheetContext, sheetSections, textValue } from '@/domain/system-sheet'
import type { BaseAttributes } from '@/domain/sheet-formula'
import type { SavedSheetField, SheetValues } from '@/types/system.types'

/** `base`: atributos da ficha base, para as fórmulas com {FOR}… */
const props = defineProps<{ fields: SavedSheetField[]; values: SheetValues; systemName: string; base?: BaseAttributes | null }>()
/** Calculados e Rolagens com os valores da ficha. */
const context = computed(() => sheetContext(props.fields, props.values, props.base))
/** Com seções, a ordem do dono; sem seções, os grupos por tipo. */
const sections = computed(() => sheetSections(props.fields))
</script>
