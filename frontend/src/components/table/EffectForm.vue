<template>
  <!--
    Campos de um efeito: um ícone pronto (traz o nome e o tipo) e os números de quem põe.
    Sem <form> próprio: a aba Combate (TokenCombat) e o editor da habilidade (SkillModal)
    põem os campos dentro do formulário deles.
  -->
  <div class="space-y-3">
    <div>
      <p class="vtt-label mb-1.5">Ícone</p>
      <div class="grid grid-cols-6 gap-1.5" role="group" aria-label="Ícone do efeito">
        <button
          v-for="(p, i) in EFFECT_PRESETS"
          :key="p.id"
          type="button"
          class="flex justify-center rounded-full focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
          :class="model.icon === p.id ? 'ring-2 ring-accent' : 'opacity-80 hover:opacity-100'"
          :aria-pressed="model.icon === p.id"
          :aria-label="p.name"
          :data-tip="p.name"
          :data-tip-start="i % 6 === 0 || undefined"
          :data-tip-end="i % 6 === 5 || undefined"
          :data-testid="`effect-icon-${p.id}`"
          @click="model = pickPreset(model, p.id)"
        >
          <EffectBadge :effect="{ name: p.name, kind: p.kind, icon: p.id, perTurn: 0 }" size="sm" />
        </button>
      </div>
    </div>

    <BaseInput v-model="name" label="Nome do efeito" :maxlength="EFFECT_LIMITS.name" required />
    <div class="grid grid-cols-2 gap-1" role="radiogroup" aria-label="Tipo do efeito">
      <button
        v-for="kind in (['BUFF', 'DEBUFF'] as const)"
        :key="kind"
        type="button"
        role="radio"
        :aria-checked="model.kind === kind"
        class="rounded-md px-2 py-1.5 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
        :class="model.kind === kind ? 'bg-accent-bg text-on-accent' : 'bg-surface text-fg-muted hover:text-fg'"
        @click="model = { ...model, kind }"
      >
        {{ EFFECT_KIND_LABELS[kind] }}
      </button>
    </div>

    <!-- Na batalha: duração em turnos do alvo e dano/cura no começo de cada turno dele -->
    <BaseInput v-model="turnsText" type="number" label="Duração (turnos)" placeholder="Até tirar" :min="1" :max="EFFECT_LIMITS.turns" />
    <div class="grid grid-cols-2 gap-2">
      <BaseSelect v-model="turnKind" label="Por turno" :options="TURN_OPTIONS" />
      <BaseInput v-if="turnKind" v-model="turnAmount" type="number" label="Quanto" :min="1" :max="EFFECT_LIMITS.perTurn" />
    </div>
    <BaseSwitch
      v-model="skipTurn"
      :label="SKIP_TURN_LABEL"
      hint="Na batalha, a peça pula o turno enquanto o efeito durar."
      testid="effect-skip-turn"
    />

    <!-- O que é raro fica guardado: mudar os máximos e a vantagem nos testes -->
    <details class="rounded-md border border-line" data-testid="effect-more">
      <summary class="cursor-pointer px-2.5 py-1.5 text-sm font-semibold text-fg-muted hover:text-fg">Mais opções</summary>
      <div class="space-y-2 px-2.5 pb-2.5">
        <div class="grid gap-2" :class="hasSpark ? 'grid-cols-2' : 'grid-cols-1'">
          <BaseInput v-model="maxHp" type="number" label="Vida máx. (±)" :min="-EFFECT_LIMITS.modifier" :max="EFFECT_LIMITS.modifier" />
          <BaseInput v-if="hasSpark" v-model="maxSpark" type="number" label="Centelha máx. (±)" :min="-EFFECT_LIMITS.modifier" :max="EFFECT_LIMITS.modifier" />
        </div>
        <BaseSelect v-model="testChoice" label="Testes" :options="TEST_OPTIONS" />
      </div>
    </details>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseSwitch from '@/components/ui/BaseSwitch.vue'
import EffectBadge from './EffectBadge.vue'
import { EFFECT_KIND_LABELS, EFFECT_LIMITS, EFFECT_PRESETS, EFFECT_TEST_LABELS, SKIP_TURN_LABEL, pickPreset } from '@/domain/token-effects'
import type { EffectInput } from '@/types/table.types'

/** `hasSpark` = o alvo tem Centelha (criaturas e sistemas sem Centelha: o campo some). */
defineProps<{ hasSpark: boolean }>()
const model = defineModel<EffectInput>({ required: true })

const TEST_OPTIONS = [
  { value: '', label: 'Sem mudança' },
  { value: 'VANTAGEM', label: EFFECT_TEST_LABELS.VANTAGEM },
  { value: 'DESVANTAGEM', label: EFFECT_TEST_LABELS.DESVANTAGEM },
]

const TURN_OPTIONS = [
  { value: '', label: 'Nada' },
  { value: 'DANO', label: 'Dano' },
  { value: 'CURA', label: 'Cura' },
]

/** Um campo do efeito: cada mudança troca o objeto inteiro (o `v-model` de quem usa recebe o novo). */
function field<K extends keyof EffectInput>(key: K) {
  return computed({
    get: () => model.value[key],
    set: (value: EffectInput[K]) => (model.value = { ...model.value, [key]: value }),
  })
}
const name = field('name')
const maxHp = field('maxHp')
const maxSpark = field('maxSpark')
const skipTurn = field('skipTurn')

/** Por turno: o efeito guarda um número só (negativo = dano, positivo = cura). */
const turnKind = computed({
  get: () => (model.value.perTurn < 0 ? 'DANO' : model.value.perTurn > 0 ? 'CURA' : ''),
  set: (kind: string) => {
    const amount = Math.abs(model.value.perTurn) || 1
    model.value = { ...model.value, perTurn: kind === 'DANO' ? -amount : kind === 'CURA' ? amount : 0 }
  },
})
const turnAmount = computed({
  get: () => Math.abs(model.value.perTurn),
  set: (value: number | string) => {
    const amount = Math.abs(Math.round(Number(value))) || 0
    model.value = { ...model.value, perTurn: model.value.perTurn < 0 ? -amount : amount }
  },
})
/** Duração: vazio (o campo devolve 0) = até alguém tirar. */
const turnsText = computed({
  get: () => (model.value.turns === null ? '' : model.value.turns),
  set: (value: number | string) =>
    (model.value = { ...model.value, turns: String(value).trim() === '' || Number(value) === 0 ? null : Number(value) }),
})

/** O select trabalha com texto; o efeito guarda `null` para "sem mudança". */
const testChoice = computed({
  get: () => model.value.test ?? '',
  set: (v: string) => (model.value = { ...model.value, test: v === 'VANTAGEM' || v === 'DESVANTAGEM' ? v : null }),
})
</script>
