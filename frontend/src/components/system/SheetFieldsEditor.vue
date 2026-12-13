<template>
  <!--
    Lista de campos de uma ficha do sistema (de personagem ou de NPC): nome, tipo, atributo da perícia, marcas, opções,
    seções e ordem (arrastando pela alça ou com as setas). Com "preview", a prévia ao vivo da ficha fica ao lado
    (telas largas) ou na aba "Prévia" (celular e telas menores).
  -->
  <div class="space-y-3">
    <div
      v-if="preview"
      class="flex gap-1 rounded-md border border-line bg-raised p-1 xl:hidden"
      role="tablist"
      :aria-label="`Campos ou prévia${ariaSuffix}`"
    >
      <button
        v-for="tab in TABS"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="view === tab.id"
        class="flex-1 rounded px-3 py-1.5 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="view === tab.id ? 'bg-surface text-fg shadow-sm' : 'text-fg-muted hover:text-fg'"
        :data-testid="`${testidPrefix}-tab-${tab.id}`"
        @click="view = tab.id"
      >
        {{ tab.label }}
      </button>
    </div>

    <div :class="preview && 'xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-6'">
      <div class="space-y-3" :class="preview && view === 'preview' && 'hidden xl:block'">
        <ul v-if="fields.length" ref="listEl" class="space-y-2">
          <li
            v-for="(field, i) in fields"
            :key="field.id ?? `novo-${i}`"
            class="flex items-start gap-1 rounded-md"
            :class="[isSection(field) && 'border-l-4 border-accent bg-raised py-2 pr-2', dragging === i && 'opacity-60 ring-2 ring-accent/50']"
            :data-sort-index="i"
            :data-testid="`${testidPrefix}-${i}`"
          >
            <!-- Alça: arrastar muda a ordem (no toque também; as setas fazem o mesmo pelo teclado) -->
            <button
              type="button"
              class="mt-1.5 flex shrink-0 cursor-grab touch-none items-center justify-center rounded p-1 text-fg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none active:cursor-grabbing"
              :aria-label="`Arrastar ${field.label || (isSection(field) ? 'a seção' : 'o campo')}${ariaSuffix}`"
              title="Arraste para mudar a ordem"
              :data-testid="`${testidPrefix}-grip-${i}`"
              @pointerdown="startDrag(i, $event)"
            >
              <AppIcon name="grip" :size="16" />
            </button>

            <div class="min-w-0 flex-1 space-y-2">
              <p v-if="isSection(field)" class="text-[0.7rem] font-semibold tracking-wide text-accent uppercase">Seção</p>
              <div class="flex flex-wrap items-start gap-2 sm:flex-nowrap">
                <input
                  v-model="field.label"
                  type="text"
                  :aria-label="`${isSection(field) ? 'Nome da seção' : 'Nome do campo'} ${i + 1}${ariaSuffix}`"
                  :placeholder="isSection(field) ? 'Nome da seção (ex.: Combate)' : 'Nome do campo'"
                  :maxlength="SHEET_LIMITS.label"
                  :class="[fieldClasses, 'min-w-0 flex-1 border-line', isSection(field) ? 'basis-0 font-semibold' : 'basis-full sm:basis-0']"
                />
                <template v-if="!isSection(field)">
                  <!-- Largura fixa no computador (o fieldClasses traz w-full); no celular, divide a linha com os botões -->
                  <div class="min-w-0 flex-1 sm:w-40 sm:flex-none">
                    <select v-model="field.type" :aria-label="`Tipo do campo ${field.label || i + 1}${ariaSuffix}`" :class="[fieldClasses, 'border-line']">
                      <option v-for="t in SHEET_FIELD_TYPES" :key="t.type" :value="t.type">{{ t.label }}</option>
                    </select>
                  </div>
                  <!-- Perícia: o atributo dela (as regras estilo D&D e Ordem Paranormal usam no teste) -->
                  <div v-if="field.type === 'PERICIA' && attributes.length" class="min-w-0 flex-1 sm:w-40 sm:flex-none">
                    <select
                      :value="field.attribute ?? ''"
                      :aria-label="`Atributo da perícia ${field.label || i + 1}${ariaSuffix}`"
                      :class="[fieldClasses, 'border-line']"
                      :data-testid="`${attributeTestidPrefix}-${i}`"
                      @change="field.attribute = ($event.target as HTMLSelectElement).value || undefined"
                    >
                      <option value="">Sem atributo</option>
                      <option v-for="a in attributes" :key="a.id" :value="a.id">{{ a.label }}</option>
                    </select>
                  </div>
                  <!-- Marcas: quantas bolinhas (o div segura a largura: o fieldClasses traz w-full) -->
                  <div v-if="field.type === 'MARCAS'" class="w-20 shrink-0">
                    <input
                      :value="marksOf(field)"
                      type="number"
                      min="1"
                      :max="SHEET_LIMITS.marks"
                      :aria-label="`Quantas marcas em ${field.label || i + 1}${ariaSuffix}`"
                      title="Quantas marcas (1 a 10)"
                      :class="[fieldClasses, 'border-line text-center']"
                      :data-testid="`${testidPrefix}-marks-${i}`"
                      @input="field.marks = Math.trunc(Number(($event.target as HTMLInputElement).value)) || 1"
                    />
                  </div>
                </template>
                <div class="flex shrink-0 gap-1">
                  <BaseButton variant="ghost" size="icon" :disabled="i === 0" :aria-label="`Subir ${field.label || 'o campo'}${ariaSuffix}`" @click="move(i, -1)">
                    <AppIcon name="chevron-up" :size="16" />
                  </BaseButton>
                  <BaseButton
                    variant="ghost"
                    size="icon"
                    :disabled="i === fields.length - 1"
                    :aria-label="`Descer ${field.label || 'o campo'}${ariaSuffix}`"
                    @click="move(i, 1)"
                  >
                    <AppIcon name="chevron-down" :size="16" />
                  </BaseButton>
                  <BaseButton
                    variant="danger-ghost"
                    size="icon"
                    :aria-label="`Remover ${isSection(field) ? 'a seção' : 'o campo'} ${field.label || i + 1}${ariaSuffix}`"
                    @click="fields.splice(i, 1)"
                  >
                    <AppIcon name="trash" :size="16" />
                  </BaseButton>
                </div>
              </div>
              <!-- Escolha: as opções, uma por linha -->
              <label v-if="field.type === 'ESCOLHA'" class="block">
                <span class="mb-1 block text-xs text-fg-muted">Opções de {{ field.label || 'escolha' }} (uma por linha)</span>
                <textarea
                  :value="(field.options ?? []).join('\n')"
                  rows="3"
                  :maxlength="SHEET_LIMITS.options * (SHEET_LIMITS.option + 1)"
                  placeholder="Leal&#10;Neutro&#10;Caótico"
                  :class="[fieldClasses, 'w-full border-line']"
                  :data-testid="`${testidPrefix}-options-${i}`"
                  @input="field.options = ($event.target as HTMLTextAreaElement).value.split('\n')"
                />
              </label>
              <!-- Lista: as colunas (Texto, Número ou Rolagem) -->
              <div v-if="field.type === 'LISTA'" class="space-y-1.5" :data-testid="`${testidPrefix}-columns-${i}`">
                <span class="block text-xs text-fg-muted">Colunas de {{ field.label || 'lista' }} (a coluna Rolagem guarda os dados de cada linha)</span>
                <div v-for="(column, j) in field.columns ?? []" :key="column.id ?? j" class="flex items-center gap-2">
                  <input
                    v-model="column.label"
                    type="text"
                    :maxlength="SHEET_LIMITS.column"
                    placeholder="Nome da coluna"
                    :aria-label="`Nome da coluna ${j + 1} de ${field.label || i + 1}${ariaSuffix}`"
                    :class="[fieldClasses, 'min-w-0 flex-1 border-line']"
                  />
                  <div class="w-32 shrink-0">
                    <select v-model="column.type" :aria-label="`Tipo da coluna ${column.label || j + 1}${ariaSuffix}`" :class="[fieldClasses, 'border-line']">
                      <option v-for="t in COLUMN_TYPES" :key="t.type" :value="t.type">{{ t.label }}</option>
                    </select>
                  </div>
                  <BaseButton
                    variant="danger-ghost"
                    size="icon"
                    :aria-label="`Remover a coluna ${column.label || j + 1}${ariaSuffix}`"
                    @click="field.columns!.splice(j, 1)"
                  >
                    <AppIcon name="trash" :size="16" />
                  </BaseButton>
                </div>
                <BaseButton
                  v-if="(field.columns?.length ?? 0) < SHEET_LIMITS.columns"
                  variant="ghost"
                  size="sm"
                  :data-testid="`${testidPrefix}-add-column-${i}`"
                  @click="addColumn(field)"
                >
                  <AppIcon name="plus" :size="15" /> Adicionar coluna
                </BaseButton>
              </div>
              <!-- Calculado e Rolagem: a fórmula, com os campos entre chaves -->
              <label v-if="isFormulaType(field.type)" class="block">
                <span class="mb-1 block text-xs text-fg-muted">
                  {{ field.type === 'CALCULADO' ? 'Conta' : 'Dados' }} de {{ field.label || 'campo' }}, com os campos entre chaves
                </span>
                <input
                  :value="field.formula ?? ''"
                  type="text"
                  :maxlength="SHEET_LIMITS.formula"
                  :placeholder="field.type === 'CALCULADO' ? '({FOR} - 10) / 2' : '1d20 + {FOR}'"
                  :aria-label="`Fórmula de ${field.label || i + 1}${ariaSuffix}`"
                  :class="[fieldClasses, 'w-full border-line font-mono']"
                  :data-testid="`${testidPrefix}-formula-${i}`"
                  @input="field.formula = ($event.target as HTMLInputElement).value"
                />
                <span v-if="formulaHint(field)" class="mt-1 block text-xs text-fg-muted">Pode usar: {{ formulaHint(field) }}</span>
              </label>
            </div>
          </li>
        </ul>
        <slot />
        <p v-if="removeNote && fields.length" class="text-xs text-fg-muted">{{ removeNote }}</p>
        <p v-if="error" class="text-sm text-danger">{{ error }}</p>
        <div v-if="fields.length < SHEET_LIMITS.fields" class="flex flex-wrap gap-2">
          <BaseButton variant="secondary" size="sm" :data-testid="`${testidPrefix}-add`" @click="add('ATRIBUTO')">
            <AppIcon name="plus" :size="15" /> Adicionar campo
          </BaseButton>
          <BaseButton variant="secondary" size="sm" :data-testid="`${testidPrefix}-add-section`" @click="add('SECAO')">
            <AppIcon name="layers" :size="15" /> Adicionar seção
          </BaseButton>
        </div>
      </div>

      <!-- Prévia ao vivo: a ficha como o jogador vai ver ao preencher (nada daqui é salvo) -->
      <section
        v-if="preview"
        class="mt-3 rounded-md border border-dashed border-line p-3 xl:sticky xl:top-4 xl:mt-0"
        :class="view === 'fields' && 'hidden xl:block'"
        :aria-label="`Prévia da ficha${ariaSuffix}`"
        :data-testid="`${testidPrefix}-preview`"
      >
        <p class="mb-3 text-xs font-semibold tracking-wide text-fg-muted uppercase">Prévia da ficha</p>
        <FormSystemSheet v-if="shownFields.length" v-model:values="previewValues" :fields="shownFields" system-name="" />
        <p v-else class="text-sm text-fg-muted">Adicione campos para ver como a ficha fica.</p>
        <p v-if="shownFields.length" class="mt-3 text-xs text-fg-muted">Pode preencher para testar: nada daqui é salvo.</p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import FormSystemSheet from '@/components/character/form/FormSystemSheet.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { fieldClasses } from '@/components/ui/field-classes'
import {
  attributeOptions,
  COLUMN_TYPES,
  isSection,
  marksOf,
  moveField,
  moveTo,
  newColumnId,
  newFieldId,
  previewFields,
  SHEET_FIELD_TYPES,
  SHEET_LIMITS,
} from '@/domain/system-sheet'
import { formulaNames, isFormulaType } from '@/domain/sheet-formula'
import type { SheetField, SheetFieldType, SheetValues } from '@/types/system.types'

const fields = defineModel<SheetField[]>({ required: true })
const props = withDefaults(
  defineProps<{
    /** Aviso sobre remover campos (só na edição). */
    removeNote?: string
    error?: string
    /** Prefixos dos data-testid (a ficha de NPC usa outros, para não repetir os da ficha de personagem). */
    testidPrefix?: string
    attributeTestidPrefix?: string
    /** Fim dos nomes acessíveis (" da ficha de NPC"), para os botões das duas listas não terem o mesmo nome. */
    ariaSuffix?: string
    /** Mostra a prévia ao vivo da ficha (ao lado nas telas largas; numa aba nas outras). */
    preview?: boolean
    /** As fórmulas podem usar os Atributos da ficha base ({FOR}…): ficha de personagem de um sistema com os Atributos. */
    baseAttributes?: boolean
  }>(),
  {
    removeNote: '',
    error: '',
    testidPrefix: 'sheet-field',
    attributeTestidPrefix: 'field-attribute',
    ariaSuffix: '',
    preview: false,
    baseAttributes: false,
  },
)

/** Atributos da lista, para ligar cada perícia ao seu. */
const attributes = computed(() => attributeOptions(fields.value))

/** Campos que a fórmula pode usar, entre chaves ("{FOR}, {Agilidade}…"); vazio se não houver nenhum. */
function formulaHint(field: SheetField): string {
  return formulaNames(fields.value, { baseAttributes: props.baseAttributes }, field)
    .slice(0, 12)
    .map((name) => `{${name}}`)
    .join(', ')
}

function add(type: SheetFieldType) {
  fields.value.push({ id: newFieldId(fields.value.map((f) => f.id)), label: '', type })
}

/** Coluna nova da Lista (Texto; a primeira costuma ser o nome do item). */
function addColumn(field: SheetField) {
  const columns = field.columns ?? []
  field.columns = [...columns, { id: newColumnId(columns), label: '', type: 'TEXTO' }]
}

function move(index: number, direction: -1 | 1) {
  fields.value = moveField(fields.value, index, direction)
}

// ── Prévia ──
const TABS = [
  { id: 'fields', label: 'Campos' },
  { id: 'preview', label: 'Prévia' },
] as const
const view = ref<(typeof TABS)[number]['id']>('fields')
/** Valores de teste da prévia (só na tela). */
const previewValues = ref<SheetValues>({})
const shownFields = computed(() => previewFields(fields.value))

// ── Arrastar para ordenar ──
const listEl = ref<HTMLElement | null>(null)
/** Posição do campo sendo arrastado (acompanha o campo enquanto ele muda de lugar). */
const dragging = ref<number | null>(null)

/**
 * Arrasta pela alça (mouse ou toque): passando da metade do vizinho, o campo troca de lugar
 * (a regra da metade evita o vaivém quando os campos têm alturas diferentes).
 */
function startDrag(index: number, event: PointerEvent) {
  if (event.button !== 0) return
  event.preventDefault()
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture?.(event.pointerId)
  dragging.value = index

  const onMove = (e: PointerEvent) => {
    const from = dragging.value
    if (from === null) return
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-sort-index]')
    if (!target || !listEl.value?.contains(target)) return
    const over = Number(target.dataset.sortIndex)
    if (!Number.isInteger(over) || over === from) return
    const rect = target.getBoundingClientRect()
    const middle = rect.top + rect.height / 2
    if ((over > from && e.clientY < middle) || (over < from && e.clientY > middle)) return
    fields.value = moveTo(fields.value, from, over)
    dragging.value = over
  }
  const stop = () => {
    dragging.value = null
    handle.removeEventListener('pointermove', onMove)
    handle.removeEventListener('pointerup', stop)
    handle.removeEventListener('pointercancel', stop)
  }
  handle.addEventListener('pointermove', onMove)
  handle.addEventListener('pointerup', stop)
  handle.addEventListener('pointercancel', stop)
}
</script>
