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
      <p class="-mt-1 mb-4 text-xs text-fg-muted">Vida, Centelha, Brasa, Alma e Movimento saem dos atributos e são calculados sozinhos.</p>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <CalculatedStat label="Vida" formula="(CON + TAM) ÷ 2" :value="preview.vitality" tone="text-vitality" />
        <CalculatedStat
          label="Centelha"
          :formula="selectedClass ? SPARK_FORMULA_LABEL[selectedClass.archetype] : ''"
          :value="sparkPreview"
          tone="text-spark"
          empty="Escolha uma classe"
          data-testid="spark-preview"
        />
        <CalculatedStat
          label="Brasa"
          :formula="selectedClass ? 'POD ÷ 2' : ''"
          :value="selectedClass ? preview.embers : null"
          tone="text-ember"
          empty="Escolha uma classe"
          data-testid="embers-preview"
        />
        <CalculatedStat label="Alma" formula="POD × 12" :value="preview.soul" tone="text-soul" />
        <CalculatedStat label="Movimento" formula="FOR e DES × TAM" :value="preview.movement" />
        <CalculatedStat label="Dano Extra" formula="FOR + TAM" :value="damageBonusLabel(preview.combat.damageBonus)" />
        <BaseInput v-model="form.initiative" label="Iniciativa" type="number" />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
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
import { ARCHETYPE_PRIMARY_ATTRIBUTE, SPARK_FORMULA_LABEL } from '@/utils/spark'
import type { CharacterForm } from '@/domain/character-form'
import type { CharacterAttributes, RPGClass } from '@/types/character.types'

const form = defineModel<CharacterForm>('form', { required: true })

const props = defineProps<{ selectedClass: RPGClass | null; sparkPreview: number | null }>()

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

/** Destaca os campos que entram no cálculo da Centelha. */
function isSparkAttribute(key: keyof CharacterAttributes) {
  if (!props.selectedClass) return false
  return key === 'power' || key === ARCHETYPE_PRIMARY_ATTRIBUTE[props.selectedClass.archetype]
}
</script>
