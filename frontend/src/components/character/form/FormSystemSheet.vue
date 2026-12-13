<template>
  <!-- @container: a prévia do editor do sistema é estreita; a grade se ajusta à largura da caixa, não da tela -->
  <div class="@container space-y-6">
    <p v-if="systemName" class="text-sm text-fg-muted">
      Campos próprios do sistema <strong class="text-fg">{{ systemName }}</strong>. Na mesa, tocar num atributo ou numa perícia daqui rola o teste do
      sistema.
    </p>

    <section v-for="section in sections" :key="section.key" :data-testid="`sheet-section-${section.key}`">
      <SectionTitle v-if="section.title">{{ section.title }}</SectionTitle>

      <div class="grid grid-cols-1 gap-2 @md:grid-cols-2">
        <template v-for="field in section.fields" :key="field.id">
          <label v-if="field.type === 'TEXTO'" class="block @md:col-span-2">
            <span class="mb-1 block text-sm font-semibold text-fg">{{ field.label }}</span>
            <textarea
              :value="textValue(values, field.id)"
              rows="2"
              :maxlength="SHEET_LIMITS.text"
              :class="[fieldClasses, 'w-full border-line']"
              @input="values[field.id] = ($event.target as HTMLTextAreaElement).value"
            />
          </label>

          <div v-else-if="field.type === 'RECURSO'" class="flex items-center gap-2 rounded-md border border-line bg-raised px-3 py-1.5">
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

          <label v-else-if="field.type === 'MARCADOR'" class="flex items-center gap-3 rounded-md border border-line bg-raised px-3 py-2">
            <input
              type="checkbox"
              class="size-4 accent-[var(--c-accent)]"
              :checked="checkedValue(values, field.id)"
              :data-testid="`sheet-check-${field.id}`"
              @change="values[field.id] = ($event.target as HTMLInputElement).checked"
            />
            <span class="flex-1 truncate text-sm text-fg">{{ field.label }}</span>
          </label>

          <label v-else-if="field.type === 'ESCOLHA'" class="block">
            <span class="mb-1 block text-sm font-semibold text-fg">{{ field.label }}</span>
            <select
              :value="textValue(values, field.id)"
              :class="[fieldClasses, 'border-line']"
              :data-testid="`sheet-choice-${field.id}`"
              @change="values[field.id] = ($event.target as HTMLSelectElement).value"
            >
              <option value="">—</option>
              <option v-for="option in field.options ?? []" :key="option" :value="option">{{ option }}</option>
            </select>
          </label>

          <div v-else-if="field.type === 'MARCAS'" class="flex items-center gap-3 rounded-md border border-line bg-raised px-3 py-2">
            <span class="flex-1 truncate text-sm text-fg">{{ field.label }}</span>
            <SheetMarks :marks="marksOf(field)" :value="marksValue(values, field)" :label="field.label" editable @change="values[field.id] = $event" />
          </div>

          <!-- Calculado: a ficha faz a conta (ninguém digita) -->
          <div
            v-else-if="field.type === 'CALCULADO'"
            class="flex items-center gap-3 rounded-md border border-dashed border-line px-3 py-1.5"
            :title="field.formula"
            :data-testid="`sheet-calc-${field.id}`"
          >
            <span class="flex-1 truncate text-sm text-fg">{{ field.label }}</span>
            <span class="w-16 text-center text-base font-semibold text-fg tabular-nums sm:text-sm">{{ context.numbers[field.id] ?? 0 }}</span>
          </div>

          <!-- Rolagem: os dados com os valores da ficha (na mesa, tocar rola no chat) -->
          <div
            v-else-if="field.type === 'ROLAGEM'"
            class="flex items-center gap-2 rounded-md border border-dashed border-line px-3 py-1.5"
            :title="field.formula"
            :data-testid="`sheet-roll-${field.id}`"
          >
            <AppIcon name="dice" :size="15" class="shrink-0 text-accent" />
            <span class="flex-1 truncate text-sm text-fg">{{ field.label }}</span>
            <code class="text-sm text-fg-muted">{{ context.rolls[field.id] ?? '' }}</code>
          </div>

          <label v-else class="flex items-center gap-3 rounded-md border border-line bg-raised px-3 py-1.5">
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
        </template>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import { fieldClasses } from '@/components/ui/field-classes'
import SheetMarks from '@/components/system/SheetMarks.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import {
  checkedValue,
  fieldAttributeLabel,
  marksOf,
  marksValue,
  numberValue,
  resourceValue,
  sheetContext,
  sheetSections,
  SHEET_LIMITS,
  textValue,
} from '@/domain/system-sheet'
import type { BaseAttributes } from '@/domain/sheet-formula'
import type { SavedSheetField, SheetValues } from '@/types/system.types'

const values = defineModel<SheetValues>('values', { required: true })
/** `systemName` vazio (prévia do editor do sistema) esconde a frase de abertura. */
/** `base`: atributos da ficha base, para as fórmulas com {FOR}… (sem eles, 10). */
const props = defineProps<{ fields: SavedSheetField[]; systemName: string; base?: BaseAttributes | null }>()

/** Calculados e Rolagens, refeitos a cada mudança nos valores. */
const context = computed(() => sheetContext(props.fields, values.value, props.base))

/** Com seções, a ordem do dono; sem seções, os grupos por tipo. */
const sections = computed(() => sheetSections(props.fields))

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
