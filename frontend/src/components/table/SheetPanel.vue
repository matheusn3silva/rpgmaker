<template>
  <FloatingPanel title="Ficha" icon="scroll" @close="$emit('close')">
    <SheetPicker v-model="tokenId" :options="options" />

    <StateMessage v-if="loading && !sheet" tone="loading">Abrindo a ficha…</StateMessage>
    <template v-else-if="sheet && token">
      <div class="mb-3 flex items-center gap-3">
        <CharacterAvatar :src="sheet.photoUrl" :name="sheet.name" :archetype="sheet.archetype" size="sm" />
        <div class="min-w-0">
          <p class="truncate font-semibold text-fg">{{ sheet.name }}</p>
          <p class="truncate text-sm text-fg-muted">{{ [sheet.className, `Grau ${sheet.level}`].filter(Boolean).join(' · ') }}</p>
        </div>
      </div>

      <!-- Vida, Centelha e Brasa da mesa (editáveis) -->
      <div class="space-y-3">
        <ResourceBar
          label="Vida"
          kind="hp"
          :value="token.hp"
          :max="token.maxHp"
          :shield="token.shield"
          editable
          @change="$emit('update', { hp: $event })"
        />
        <ResourceBar
          v-if="token.spark !== null && token.maxSpark !== null"
          label="Centelha"
          kind="spark"
          :value="token.spark"
          :max="token.maxSpark"
          editable
          @change="$emit('update', { spark: $event })"
        />
        <ResourceBar
          v-if="token.embers !== null && token.maxEmbers !== null && token.maxEmbers > 0"
          label="Brasa"
          kind="embers"
          :value="token.embers"
          :max="token.maxEmbers"
          editable
          @change="$emit('update', { embers: $event })"
        />
      </div>

      <dl v-if="sheet.status" class="mt-3 grid grid-cols-3 gap-1.5 text-center">
        <div v-for="s in statusList" :key="s.label" class="rounded-md border border-line bg-raised px-1 py-1.5">
          <dt class="text-[0.7rem] font-semibold tracking-wide text-fg-muted uppercase">{{ s.label }}</dt>
          <dd class="text-lg font-bold text-fg tabular-nums">{{ s.value }}</dd>
        </div>
      </dl>
      <SheetStatusEditor v-if="sheet.status" :status="sheet.status" :busy="rolling" @save="$emit('sheet-status', $event)" />

      <!-- Testes pela regra do sistema da mesa; o Mestre pode dar vantagem ou desvantagem -->
      <div class="mt-4 rounded-lg bg-raised p-2">
        <p class="mb-1.5 text-xs text-fg-muted">
          Toque num atributo ou perícia para fazer um <strong class="text-fg">teste ({{ rule.dice }})</strong>. O resultado vai para o chat.
        </p>
        <div class="grid grid-cols-3 gap-1" role="radiogroup" aria-label="Tipo de teste">
          <button
            v-for="m in TEST_MODES"
            :key="m"
            type="button"
            role="radio"
            :aria-checked="mode === m"
            class="rounded-md px-1 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
            :class="mode === m ? 'bg-accent-bg text-on-accent' : 'bg-surface text-fg-muted hover:text-fg'"
            :title="rule.modes[m]"
            @click="mode = m"
          >
            {{ TEST_MODE_LABELS[m].label }}
          </button>
        </div>
        <p v-if="effectsOnTests.length" class="mt-1.5 text-xs text-fg-muted" data-testid="test-effects">
          Efeitos nos testes:
          <strong v-for="(e, i) in effectsOnTests" :key="e.id" class="text-fg">{{ i ? ', ' : '' }}{{ e.name }} ({{ TEST_MODE_LABELS[e.test!].label.toLowerCase() }})</strong>.
          Vantagem e desvantagem se anulam.
        </p>
      </div>

      <!-- Atributos (toque = teste) -->
      <h3 v-if="sheet.attributes" class="mt-4 mb-1.5 text-sm font-semibold text-fg-muted">Atributos</h3>
      <ul v-if="sheet.attributes" class="grid grid-cols-4 gap-1.5 text-center">
        <li v-for="a in ATTRIBUTES" :key="a.key">
          <button
            type="button"
            class="w-full rounded-md border border-line px-1 py-1.5 hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-60"
            :disabled="rolling"
            :title="`Teste de ${a.label}: ${describeTest(testRule, sheet.attributes[a.key])}`"
            :aria-label="`Teste de ${a.label} (${sheet.attributes[a.key]})`"
            @click="test('roll-attribute', a.key)"
          >
            <span class="block text-[0.7rem] font-semibold tracking-wide text-fg-muted">{{ a.abbr }}</span>
            <span class="block text-lg font-bold text-fg tabular-nums">{{ sheet.attributes[a.key] }}</span>
          </button>
        </li>
      </ul>

      <!-- Perícias (toque = teste), se o sistema da ficha usa as da ficha base -->
      <template v-if="usesProficiencies">
      <h3 class="mt-4 mb-1.5 text-sm font-semibold text-fg-muted">Perícias</h3>

      <div v-for="group in groups" :key="group.category" class="mb-2">
        <p class="mb-1 text-xs font-semibold tracking-wide text-fg-muted uppercase">{{ group.label }}</p>
        <ul class="grid grid-cols-1 gap-1 min-[380px]:grid-cols-2">
          <li v-for="p in group.items" :key="p.id">
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-50"
              :disabled="rolling"
              :title="`Teste de ${p.name}: ${describeTest(testRule, p.value)}`"
              @click="test('roll-proficiency', p.id)"
            >
              <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ p.name }}</span>
              <span class="text-sm font-bold tabular-nums" :class="p.value ? 'text-fg' : 'text-fg-muted'">{{ p.value }}</span>
            </button>
          </li>
        </ul>
      </div>
      <button type="button" class="mt-1 text-sm font-semibold text-accent hover:underline" @click="showAll = !showAll">
        {{ showAll ? 'Mostrar só as perícias com pontos' : 'Mostrar todas as perícias' }}
      </button>
      </template>

      <!-- Ficha própria do sistema da mesa: atributos/perícias rolam o teste, recursos têm − e + -->
      <section v-if="systemSections.length" class="mt-5 border-t border-line pt-3" data-testid="system-sheet">
        <h3 class="mb-2 text-sm font-semibold text-fg">Ficha do sistema</h3>
        <div v-for="section in systemSections" :key="section.key" class="mb-3" :data-testid="`system-section-${section.key}`">
          <p v-if="section.title" class="mb-1 text-xs font-semibold tracking-wide text-fg-muted uppercase">{{ section.title }}</p>

          <!-- Dois por linha (a partir de 380px); Recurso, Marcas e Texto ocupam a linha toda -->
          <div class="grid grid-cols-1 gap-1 min-[380px]:grid-cols-2">
            <template v-for="field in section.fields" :key="field.id">
              <button
                v-if="isRollable(field.type)"
                type="button"
                class="flex w-full items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-50"
                :disabled="rolling"
                :title="`Teste de ${field.label}: ${describeTest(testRule, numberValue(systemValues, field.id), fieldContext(field))}`"
                @click="rollField(field.id)"
              >
                <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ field.label }}</span>
                <span v-if="attributeName(field)" class="shrink-0 text-[0.7rem] font-semibold tracking-wide text-fg-muted">{{ attributeName(field) }}</span>
                <span class="text-sm font-bold text-fg tabular-nums">{{ numberValue(systemValues, field.id) }}</span>
              </button>

              <!-- Rolagem: os dados com os valores da ficha (sem teste: vantagem e desvantagem não valem) -->
              <button
                v-else-if="field.type === 'ROLAGEM'"
                type="button"
                class="flex w-full items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none disabled:opacity-50"
                :disabled="rolling"
                :title="`Rolar ${field.label}: ${systemContext.rolls[field.id] ?? ''}`"
                :data-testid="`sheet-roll-${field.id}`"
                @click="$emit('roll-field', field.id, 'NORMAL')"
              >
                <AppIcon name="dice" :size="14" class="shrink-0 text-accent" />
                <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ field.label }}</span>
                <code class="shrink-0 text-xs text-fg-muted">{{ systemContext.rolls[field.id] }}</code>
              </button>

              <ResourceBar
                v-else-if="field.type === 'RECURSO'"
                class="col-span-full my-1"
                :label="field.label"
                kind="custom"
                :value="resourceValue(systemValues, field.id).current"
                :max="resourceValue(systemValues, field.id).max"
                editable
                @change="$emit('sheet-resource', field.id, $event)"
              />

              <!-- Marcador: tocar marca ou desmarca (dono ou Mestre) -->
              <button
                v-else-if="field.type === 'MARCADOR'"
                type="button"
                class="flex w-full items-center gap-2 rounded-md border border-line px-2 py-1.5 text-left hover:border-accent hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
                :aria-pressed="checkedValue(systemValues, field.id)"
                :data-testid="`sheet-check-${field.id}`"
                @click="$emit('sheet-resource', field.id, checkedValue(systemValues, field.id) ? 0 : 1)"
              >
                <span
                  class="flex size-4 shrink-0 items-center justify-center rounded border-2 border-accent"
                  :class="checkedValue(systemValues, field.id) && 'bg-accent-bg text-on-accent'"
                  aria-hidden="true"
                >
                  <AppIcon v-if="checkedValue(systemValues, field.id)" name="check" :size="11" />
                </span>
                <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ field.label }}</span>
              </button>

              <!-- Marcas: bolinhas (tocar marca até ela; tocar na última marcada desmarca) -->
              <div
                v-else-if="field.type === 'MARCAS'"
                class="col-span-full flex items-center gap-2 rounded-md border border-line px-2 py-1.5"
                :data-testid="`sheet-marks-${field.id}`"
              >
                <span class="min-w-0 flex-1 truncate text-sm text-fg">{{ field.label }}</span>
                <SheetMarks
                  :marks="marksOf(field)"
                  :value="marksValue(systemValues, field)"
                  :label="field.label"
                  editable
                  @change="$emit('sheet-resource', field.id, $event)"
                />
              </div>

              <div v-else-if="field.type === 'TEXTO'" class="col-span-full">
                <p class="text-sm font-semibold text-fg">{{ field.label }}</p>
                <p class="text-sm break-words whitespace-pre-line text-fg-muted">{{ textValue(systemValues, field.id) || '—' }}</p>
              </div>

              <!-- Lista: as linhas, com um botão por coluna Rolagem -->
              <SheetListRows
                v-else-if="field.type === 'LISTA'"
                class="col-span-full"
                :field="field"
                :values="systemValues"
                :context="systemContext"
                rollable
                :busy="rolling"
                @roll="(row, column) => $emit('roll-list', field.id, row, column)"
              />

              <!-- Número, Calculado e Escolha: só consulta -->
              <div v-else class="flex items-center gap-2 rounded-md border border-line bg-raised px-2 py-1.5">
                <span class="min-w-0 flex-1 truncate text-sm text-fg-muted">{{ field.label }}</span>
                <span class="max-w-[60%] truncate text-sm font-bold text-fg tabular-nums" :title="field.formula">{{
                  displayValue(field, systemValues, systemContext)
                }}</span>
              </div>
            </template>
          </div>
        </div>
      </section>
    </template>
  </FloatingPanel>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import CharacterAvatar from '@/components/character/CharacterAvatar.vue'
import StateMessage from '@/components/ui/StateMessage.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import SheetMarks from '@/components/system/SheetMarks.vue'
import SheetListRows from '@/components/system/SheetListRows.vue'
import FloatingPanel from './FloatingPanel.vue'
import ResourceBar from './ResourceBar.vue'
import SheetPicker from './SheetPicker.vue'
import SheetStatusEditor from './SheetStatusEditor.vue'
import { proficienciesApi } from '@/api/proficiencies.api'
import { damageBonusLabel } from '@/domain/derived-stats'
import type { EditableStatus } from '@/domain/editable-status'
import { ATTRIBUTES, groupByCategory } from '@/domain/labels'
import { describeTest, TEST_MODE_LABELS, TEST_MODES, testRuleInfo, type TestContext, type TestMode } from '@/domain/test-rules'
import {
  ALL_BASE_PARTS,
  checkedValue,
  displayValue,
  fieldAttribute,
  fieldAttributeShort,
  hasPart,
  isRollable,
  marksOf,
  marksValue,
  numberValue,
  resourceValue,
  sheetContext,
  sheetSections,
  textValue,
} from '@/domain/system-sheet'
import { testEffects } from '@/domain/token-effects'
import type { CharacterAttributes, Proficiency } from '@/types/character.types'
import type { TableSheet } from '@/types/play.types'
import type { BoardToken, TokenUpdateInput } from '@/types/table.types'
import type { SavedSheetField } from '@/types/system.types'

const props = defineProps<{
  options: BoardToken[]
  token: BoardToken | null
  sheet: TableSheet | null
  loading: boolean
  rolling: boolean
  /** Regra de teste do sistema da mesa. */
  testRule: string
}>()
const emit = defineEmits<{
  close: []
  update: [input: TokenUpdateInput]
  'roll-proficiency': [proficiencyId: number, mode: TestMode]
  'roll-attribute': [attribute: keyof CharacterAttributes, mode: TestMode]
  /** Atributo ou perícia da ficha própria do sistema. */
  'roll-field': [fieldId: string, mode: TestMode]
  /** Coluna Rolagem de uma linha da Lista da ficha do sistema. */
  'roll-list': [fieldId: string, row: number, column: string]
  /** Novo valor atual de um recurso da ficha do sistema. */
  'sheet-resource': [fieldId: string, current: number]
  /** Máximos novos da ficha (Vida, Centelha, Brasa, Alma, Movimento). */
  'sheet-status': [change: Partial<EditableStatus>]
}>()
const tokenId = defineModel<number | null>('tokenId', { required: true })

/**
 * Vantagem/desvantagem vale para um teste: o Mestre concede caso a caso,
 * então volta para "Normal" depois de rolar.
 */
const mode = ref<TestMode>('NORMAL')

/** Efeitos da peça que dão vantagem/desvantagem (o servidor junta com o tipo escolhido). */
const effectsOnTests = computed(() => testEffects(props.token?.effects ?? []))

function test(event: 'roll-proficiency', id: number): void
function test(event: 'roll-attribute', id: keyof CharacterAttributes): void
function test(event: 'roll-proficiency' | 'roll-attribute', id: number | keyof CharacterAttributes) {
  if (event === 'roll-proficiency') emit('roll-proficiency', id as number, mode.value)
  else emit('roll-attribute', id as keyof CharacterAttributes, mode.value)
  mode.value = 'NORMAL'
}

function rollField(fieldId: string) {
  emit('roll-field', fieldId, mode.value)
  mode.value = 'NORMAL'
}

/**
 * Campos da ficha do sistema, nas seções do dono (ou agrupados pelo tipo, sem seções);
 * atributos e perícias rolam. O Recurso que é a Vida da peça fica de fora: ele aparece na barra de Vida.
 */
const systemSections = computed(() => {
  const lifeField = props.sheet?.systemSheet?.lifeField
  return sheetSections((props.sheet?.systemSheet?.fields ?? []).filter((f) => f.id !== lifeField))
})

/** Atributo da perícia do sistema (o teste usa nas regras estilo D&D e Ordem Paranormal). */
function fieldContext(field: SavedSheetField): TestContext {
  const attribute = fieldAttribute(props.sheet?.systemSheet?.fields ?? [], field)
  return { kind: field.type === 'PERICIA' ? 'PERICIA' : 'ATRIBUTO', ...(attribute ? { attribute: numberValue(systemValues.value, attribute) } : {}) }
}
const attributeName = (field: SavedSheetField) => fieldAttributeShort(props.sheet?.systemSheet?.fields ?? [], field)

/** Fichas antigas (sem `baseParts`) usam a ficha completa. */
const usesProficiencies = computed(() => hasPart(props.sheet?.baseParts ?? ALL_BASE_PARTS, 'PERICIAS'))
const systemValues = computed(() => props.sheet?.systemSheet?.values ?? {})
/** Calculados e Rolagens da ficha do sistema ({FOR}… vêm dos atributos da ficha base). */
const systemContext = computed(() => sheetContext(props.sheet?.systemSheet?.fields ?? [], systemValues.value, props.sheet?.attributes))

const showAll = ref(false)
const allProficiencies = ref<Proficiency[]>([])
watch(showAll, async (all) => {
  if (all && !allProficiencies.value.length) allProficiencies.value = (await proficienciesApi.getAll()).data
})

/** Regra de teste do sistema da mesa (dado, modos e o que é preciso tirar). */
const rule = computed(() => testRuleInfo(props.testRule))

const statusList = computed(() => {
  const s = props.sheet?.status
  if (!s) return []
  const d = props.sheet?.derived
  // `null` = parte que o sistema da ficha não usa
  const list: { label: string; value: number | string | null }[] = [
    { label: 'Brasa', value: s.embers },
    { label: 'Alma', value: s.soul },
    { label: 'Mov.', value: s.movement },
    ...(d ? [{ label: 'Dano Extra', value: damageBonusLabel(d.damageBonus) }] : []),
  ]
  return list.filter((item) => item.value !== null)
})

/** Perícias do personagem (com pontos) ou todas, agrupadas por categoria. */
const groups = computed(() => {
  const own = props.sheet?.proficiencies ?? []
  const list = showAll.value
    ? allProficiencies.value.map((p) => ({ ...p, value: own.find((o) => o.id === p.id)?.value ?? 0 }))
    : own.filter((p) => p.value !== 0)
  return groupByCategory(list, (p) => p.category)
})
</script>
