<template>
  <div class="space-y-8">
    <section>
      <SectionTitle>Atributos</SectionTitle>
      <p class="-mt-1 mb-4 text-xs text-fg-faint">Valor padrão: 10. Ajuste conforme a ficha do personagem.</p>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <BaseInput
          v-for="attr in ATTRIBUTES"
          :key="attr.key"
          v-model="form[attr.key]"
          :label="`${attr.label} (${attr.abbr})`"
          type="number"
          :min="0"
          :input-class="isSparkAttribute(attr.key) ? 'ring-1 ring-spark/50' : ''"
        />
      </div>
    </section>

    <section>
      <SectionTitle>Status</SectionTitle>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <BaseInput v-model="form.vitality" label="Vida" type="number" />

        <!-- Centelha: calculada a partir dos atributos (não editável) -->
        <div>
          <p class="mb-1.5 flex items-center justify-between text-sm text-fg-muted">
            Centelha
            <span v-if="selectedClass" class="text-xs text-spark">{{ SPARK_FORMULA_LABEL[selectedClass.archetype] }}</span>
          </p>
          <div
            class="flex items-baseline gap-1.5 rounded-md border border-dashed border-line-strong px-3.5 py-2.5 text-sm"
            data-testid="spark-preview"
          >
            <template v-if="sparkPreview !== null">
              <span class="font-bold text-spark">{{ sparkPreview }}</span>
              <span class="text-xs text-fg-faint">automático</span>
            </template>
            <span v-else class="text-xs text-fg-faint">Escolha uma classe</span>
          </div>
        </div>

        <BaseInput v-model="form.embers" label="Brasa" type="number" :min="0" />
        <BaseInput v-model="form.soul" label="Alma" type="number" />
        <BaseInput v-model="form.initiative" label="Iniciativa" type="number" />
        <BaseInput v-model="form.movement" label="Movimento" type="number" />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import BaseInput from '@/components/ui/BaseInput.vue'
import SectionTitle from '@/components/ui/SectionTitle.vue'
import { ATTRIBUTES } from '@/domain/labels'
import { ARCHETYPE_PRIMARY_ATTRIBUTE, SPARK_FORMULA_LABEL } from '@/utils/spark'
import type { CharacterForm } from '@/domain/character-form'
import type { CharacterAttributes, RPGClass } from '@/types/character.types'

const form = defineModel<CharacterForm>('form', { required: true })

const props = defineProps<{ selectedClass: RPGClass | null; sparkPreview: number | null }>()

/** Destaca os campos que entram no cálculo da Centelha. */
function isSparkAttribute(key: keyof CharacterAttributes) {
  if (!props.selectedClass) return false
  return key === 'power' || key === ARCHETYPE_PRIMARY_ATTRIBUTE[props.selectedClass.archetype]
}
</script>
