<template>
  <div class="space-y-8">
    <section>
      <SectionTitle>Atributos</SectionTitle>
      <p class="-mt-1 mb-4 text-xs text-fg-muted">
        Sugestão: distribua {{ ATTRIBUTE_ARRAY.join(', ') }} (total {{ ATTRIBUTE_ARRAY_TOTAL }}).
        <span class="font-semibold" :class="total === ATTRIBUTE_ARRAY_TOTAL ? 'text-success' : 'text-fg'" data-testid="attribute-total">
          Agora: {{ total }}.
        </span>
      </p>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <BaseInput
          v-for="attr in ATTRIBUTES"
          :key="attr.key"
          v-model="form[attr.key]"
          :label="`${attr.label} (${attr.abbr})`"
          type="number"
          :min="0"
          :hint="attr.key === 'size' ? (sizeHint(form.size) ?? undefined) : undefined"
          :input-class="isSparkAttribute(attr.key) ? 'ring-1 ring-spark/50' : ''"
        />
      </div>
    </section>

    <section>
      <SectionTitle>Status</SectionTitle>
      <!-- Ficha já criada (ou importada): os status são editados à mão; o cálculo é só uma sugestão -->
      <template v-if="form.status">
        <div class="-mt-1 mb-4 flex flex-wrap items-center justify-between gap-2">
          <p class="text-xs text-fg-muted">
            Depois da criação, Vida, Centelha, Brasa, Alma e Movimento são seus: mude quando o personagem evoluir.
            Mudar os atributos não recalcula.
          </p>
          <BaseButton variant="ghost" size="sm" data-testid="use-calculation" @click="useCalculation">Usar o cálculo dos atributos</BaseButton>
        </div>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="editable-status">
          <BaseInput
            v-for="key in editableKeys"
            :key="key"
            v-model="form.status[key]"
            :label="STATUS_LABELS[key]"
            type="number"
            :min="0"
            :max="MAX_STATUS_VALUE"
            :hint="`Pelo cálculo: ${calculated[key]}`"
            :data-testid="`status-${key}`"
          />
          <CalculatedStat label="Dano Extra" formula="FOR + TAM" :value="damageBonusLabel(preview.combat.damageBonus)" />
        </div>
      </template>
      <template v-else>
      <p class="-mt-1 mb-4 text-xs text-fg-muted">
        Na criação, Vida, Centelha, Brasa, Alma e Movimento saem dos atributos. Depois de salvar, você pode mudá-los à mão.
      </p>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <CalculatedStat label="Vida" formula="(CON + TAM) ÷ 2" :value="preview.vitality" tone="text-vitality" />
        <CalculatedStat
          v-if="usesSpark"
          label="Centelha"
          :formula="sparkAttribute ? sparkFormulaLabel(sparkAttribute) : ''"
          :value="sparkPreview"
          tone="text-spark"
          empty="Escolha uma classe"
          data-testid="spark-preview"
        />
        <CalculatedStat
          v-if="usesSpark"
          label="Brasa"
          :formula="sparkAttribute ? 'POD ÷ 2' : ''"
          :value="sparkAttribute ? preview.embers : null"
          tone="text-ember"
          empty="Escolha uma classe"
          data-testid="embers-preview"
        />
        <CalculatedStat label="Alma" formula="POD × 12" :value="preview.soul" tone="text-soul" />
        <CalculatedStat label="Movimento" formula="FOR e DES × TAM" :value="preview.movement" />
        <CalculatedStat label="Dano Extra" formula="FOR + TAM" :value="damageBonusLabel(preview.combat.damageBonus)" />
      </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import CalculatedStat from './CalculatedStat.vue'
import { ATTRIBUTES } from '@/domain/labels'
import {
  ATTRIBUTE_ARRAY,
  ATTRIBUTE_ARRAY_TOTAL,
  damageBonus,
  damageBonusLabel,
  maxEmbers,
  maxVitality,
  movement,
  sizeHint,
  soul,
} from '@/domain/derived-stats'
import { sparkFormulaLabel } from '@/utils/spark'
import { calculatedStatus, EDITABLE_STATUS_KEYS, MAX_STATUS_VALUE, needsArchetype, STATUS_LABELS } from '@/domain/editable-status'
import type { CharacterForm } from '@/domain/character-form'
import type { CharacterAttributes, SparkAttribute } from '@/types/character.types'

const form = defineModel<CharacterForm>('form', { required: true })

const props = withDefaults(
  defineProps<{
    /** Atributo da Centelha da classe escolhida (`null` sem classe ou fora do RPG Maker). */
    sparkAttribute: SparkAttribute | null
    sparkPreview: number | null
    /** O sistema da ficha tem Centelha e Brasa (só o RPG Maker). */
    usesSpark?: boolean
  }>(),
  { usesSpark: true },
)

const sparkAttribute = computed(() => (props.usesSpark ? props.sparkAttribute : null))

/** Soma dos atributos, para comparar com a distribuição sugerida. */
const total = computed(() => ATTRIBUTES.reduce((sum, { key }) => sum + (Number(form.value[key]) || 0), 0))

/** Prévia dos valores calculados (quem salva é o servidor, com a mesma regra). */
const preview = computed(() => ({
  vitality: maxVitality(form.value),
  embers: maxEmbers(form.value),
  soul: soul(form.value),
  movement: movement(form.value),
  combat: damageBonus(form.value),
}))

/** O cálculo pelos atributos (sugestão depois da criação). */
const calculated = computed(() => calculatedStatus(sparkAttribute.value, form.value))

/** Centelha e Brasa só aparecem com uma classe que tenha Centelha (RPG Maker). */
const editableKeys = computed(() => EDITABLE_STATUS_KEYS.filter((key) => sparkAttribute.value || !needsArchetype(key)))

function useCalculation() {
  form.value.status = { ...calculated.value }
}

/** Destaca os campos que entram no cálculo da Centelha. */
function isSparkAttribute(key: keyof CharacterAttributes) {
  if (!sparkAttribute.value) return false
  return key === 'power' || key === sparkAttribute.value
}
</script>
